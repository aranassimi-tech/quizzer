-- Sparade quiz, media, säkerhetskopior och mobilläge
create table public.quiz(
  id uuid primary key default gen_random_uuid(),
  agare uuid references auth.users on delete set null default auth.uid(),
  titel text not null default 'Namnlöst quiz',
  data jsonb not null default '{}', live jsonb not null default '{}',
  skapad timestamptz not null default now(), andrad timestamptz not null default now(), borta timestamptz);
create index quiz_agare on public.quiz(agare);
create table public.quiz_kopior(
  id bigint generated always as identity primary key, quiz_id uuid not null references public.quiz on delete cascade,
  data jsonb not null, skapad timestamptz not null default now());
create index quiz_kopior_q on public.quiz_kopior(quiz_id,skapad desc);
create table public.media(
  id text primary key check (id ~ '^[0-9a-f]{32}$'), agare uuid references auth.users on delete set null default auth.uid(),
  typ text not null default '', storlek bigint not null default 0, skapad timestamptz not null default now());
create index media_agare on public.media(agare);
alter table public.quiz enable row level security; alter table public.quiz_kopior enable row level security; alter table public.media enable row level security;
revoke all on public.quiz, public.quiz_kopior, public.media from anon;
grant select,insert,update,delete on public.quiz to authenticated; grant select on public.quiz_kopior to authenticated; grant select,insert,delete on public.media to authenticated;
create policy egna on public.quiz for all to authenticated using (agare=(select auth.uid())) with check (agare=(select auth.uid()));
create policy egna on public.quiz_kopior for select to authenticated using (exists(select 1 from public.quiz q where q.id=quiz_id and q.agare=(select auth.uid())));
create policy egna on public.media for all to authenticated using (agare=(select auth.uid())) with check (agare=(select auth.uid()));

-- Titel, ändringstid, säkerhetskopia (högst en var tionde minut, de 40 senaste sparas) och signal till andra skärmar
create function quiz.quiz_fore() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' or new.data is distinct from old.data then new.titel:=left(coalesce(nullif(trim(new.data->>'title'),''),'Namnlöst quiz'),120); new.andrad:=now(); end if;
  return new;
end $$;
create function quiz.quiz_efter() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.data is distinct from old.data then
    if not exists(select 1 from public.quiz_kopior where quiz_id=new.id and skapad>now()-interval '10 minutes') and jsonb_typeof(old.data->'data')='array' then
      insert into public.quiz_kopior(quiz_id,data) values(new.id,old.data);
      delete from public.quiz_kopior where quiz_id=new.id and id not in(select id from public.quiz_kopior where quiz_id=new.id order by skapad desc limit 40);
    end if;
    begin perform realtime.send(jsonb_build_object('d','data','r',new.data->'rev'),'ny','quiz:'||new.id,false); exception when others then null; end;
  end if;
  if new.live is distinct from old.live then
    begin perform realtime.send(jsonb_build_object('d','live','r',new.live->'rev'),'ny','quiz:'||new.id,false); exception when others then null; end;
  end if;
  return null;
end $$;
create trigger fore before insert or update on public.quiz for each row execute function quiz.quiz_fore();
create trigger efter after update on public.quiz for each row execute function quiz.quiz_efter();

-- Konton skapas bara genom funktionen skapa-konto, som kräver en kod
create table quiz.kod(hash text primary key, kvar int not null default 1);
alter table quiz.kod enable row level security;
create function quiz.bara_med_kod() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if coalesce(new.raw_app_meta_data->>'via','')<>'kod' then raise exception 'Konton skapas med inbjudningskod'; end if;
  return new;
end $$;
revoke all on function quiz.bara_med_kod() from public;
grant usage on schema quiz to supabase_auth_admin; grant execute on function quiz.bara_med_kod() to supabase_auth_admin;
create trigger bara_med_kod before insert on auth.users for each row execute function quiz.bara_med_kod();
create function public.anvand_kod(p_kod text) returns boolean language plpgsql security definer set search_path='' as $$
begin update quiz.kod set kvar=kvar-1 where hash=quiz.h(upper(trim(p_kod))) and kvar>0; return found; end $$;
create function public.aterlamna_kod(p_kod text) returns void language sql security definer set search_path='' as $$ update quiz.kod set kvar=kvar+1 where hash=quiz.h(upper(trim(p_kod))) $$;
create function public.ta_over(p_id uuid) returns void language sql security definer set search_path='' as $$
  update public.quiz set agare=p_id where agare is null; update public.media set agare=p_id where agare is null $$;
revoke all on function public.anvand_kod(text), public.aterlamna_kod(text), public.ta_over(uuid) from public, anon, authenticated;
grant execute on function public.anvand_kod(text), public.aterlamna_kod(text), public.ta_over(uuid) to service_role;

-- Filer: privat hink, bara ägaren kommer åt
insert into storage.buckets(id,name,public,file_size_limit) values('media','media',false,52428800);
create policy media_las on storage.objects for select to authenticated using (bucket_id='media' and exists(select 1 from public.media m where m.id=name and m.agare=(select auth.uid())));
create policy media_in on storage.objects for insert to authenticated with check (bucket_id='media' and exists(select 1 from public.media m where m.id=name and m.agare=(select auth.uid())));
create policy media_ut on storage.objects for delete to authenticated using (bucket_id='media' and exists(select 1 from public.media m where m.id=name and m.agare=(select auth.uid())));

-- Mobilläget. Spelarna når bara funktionerna rum, rum_lag och rum_svar
create table quiz.rum(quiz_id uuid primary key references public.quiz on delete cascade, kod text not null unique, pub jsonb not null default '{}', egen jsonb not null default '[]', slut timestamptz, rev bigint not null default 1);
create table quiz.rumlag(quiz_id uuid not null references quiz.rum on delete cascade, lag int not null, tok text not null, primary key(quiz_id,lag));
create table quiz.rumsvar(quiz_id uuid not null references quiz.rum on delete cascade, nyckel text not null, lag int not null, val text not null default '', last boolean not null default false, steg int not null default 0, tid timestamptz not null default now(), primary key(quiz_id,nyckel,lag));
alter table quiz.rum enable row level security; alter table quiz.rumlag enable row level security; alter table quiz.rumsvar enable row level security;
create function quiz.nykod() returns text language plpgsql volatile set search_path='' as $$
declare k text; a text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin loop k:=''; for n in 1..5 loop k:=k||substr(a,1+(get_byte(extensions.gen_random_bytes(1),0)%length(a)),1); end loop; exit when not exists(select 1 from quiz.rum where kod=k); end loop; return k; end $$;
create function quiz.rumping(p_q uuid) returns void language plpgsql set search_path='' as $$
declare k text; r bigint; begin update quiz.rum set rev=rev+1 where quiz_id=p_q returning kod,rev into k,r;
 begin perform realtime.send(jsonb_build_object('r',r),'ny','rum:'||k,false); exception when others then null; end; end $$;
create function quiz.min(p_q uuid) returns boolean language sql stable set search_path='' as $$ select exists(select 1 from public.quiz where id=p_q and agare=auth.uid()) $$;
create function quiz.rumvy(r quiz.rum,p_tok text) returns jsonb language plpgsql stable set search_path='' as $$
declare me int; begin
  if coalesce(p_tok,'')<>'' then select lag into me from quiz.rumlag where quiz_id=r.quiz_id and tok=quiz.h(p_tok); end if;
  return jsonb_build_object('rev',r.rev,'pub',r.pub,'kvar',case when r.slut is not null then greatest(0,extract(epoch from r.slut-clock_timestamp())*1000) end,'me',me,
   'upp',(select coalesce(jsonb_agg(lag),'[]') from quiz.rumlag where quiz_id=r.quiz_id),
   'egen',case when me is not null then r.egen->me end,
   'mitt',case when me is not null then (select jsonb_build_object('v',val,'l',last) from quiz.rumsvar where quiz_id=r.quiz_id and nyckel=r.pub->>'k' and lag=me) end); end $$;
create function public.rum(p_kod text,p_tok text default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r quiz.rum; begin select * into r from quiz.rum where kod=upper(p_kod); if not found then return '{"fel":"saknas"}'; end if; return quiz.rumvy(r,p_tok); end $$;
create function public.rum_lag(p_kod text,p_tok text,p_lag int) returns jsonb language plpgsql security definer set search_path='' as $$
declare r quiz.rum; k text:=quiz.h(p_tok); begin
  if length(coalesce(p_tok,''))<16 then return '{"fel":"nyckel"}'; end if;
  select * into r from quiz.rum where kod=upper(p_kod) for update; if not found then return '{"fel":"saknas"}'; end if;
  if p_lag is null then delete from quiz.rumlag where quiz_id=r.quiz_id and tok=k;
  else
    if p_lag<0 or p_lag>=coalesce(jsonb_array_length(r.pub->'lag'),0) then return '{"fel":"lag"}'; end if;
    if exists(select 1 from quiz.rumlag where quiz_id=r.quiz_id and lag=p_lag and tok<>k) then return quiz.rumvy(r,p_tok)||'{"fel":"upptaget"}'; end if;
    delete from quiz.rumlag where quiz_id=r.quiz_id and tok=k; insert into quiz.rumlag values(r.quiz_id,p_lag,k);
  end if;
  perform quiz.rumping(r.quiz_id); select * into r from quiz.rum where quiz_id=r.quiz_id; return quiz.rumvy(r,p_tok); end $$;
create function public.rum_svar(p_kod text,p_tok text,p_nyckel text,p_val text,p_last boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare r quiz.rum; m int; f text; ping boolean; begin
  select * into r from quiz.rum where kod=upper(p_kod) for update; if not found then return '{"fel":"saknas"}'; end if;
  select lag into m from quiz.rumlag where quiz_id=r.quiz_id and tok=quiz.h(p_tok); if not found then return quiz.rumvy(r,null)||'{"fel":"inget_lag"}'; end if;
  if r.pub->>'v'='svara' and r.pub->>'k'=p_nyckel and (r.slut is null or clock_timestamp()<r.slut+interval '1500 ms') then
    ping:=coalesce(p_last,false) or exists(select 1 from quiz.rumsvar where quiz_id=r.quiz_id and nyckel=p_nyckel and lag=m and last);
    insert into quiz.rumsvar values(r.quiz_id,p_nyckel,m,left(coalesce(p_val,''),400),coalesce(p_last,false),coalesce((r.pub->>'st')::int,0),now())
      on conflict(quiz_id,nyckel,lag) do update set val=excluded.val,last=excluded.last,steg=excluded.steg,tid=now();
    if ping then perform quiz.rumping(r.quiz_id); end if;
  else f:='for_sent'; end if;
  select * into r from quiz.rum where quiz_id=r.quiz_id; return quiz.rumvy(r,p_tok)||case when f is null then '{}' else jsonb_build_object('fel',f) end; end $$;
-- Värdens funktioner
create function public.mob_pub(p_quiz uuid,p_pub jsonb,p_egen jsonb,p_kvar int) returns text language plpgsql security definer set search_path='' as $$
declare r quiz.rum; s timestamptz:=case when p_kvar is not null then clock_timestamp()+make_interval(secs=>p_kvar/1000.0) end; begin
  if not quiz.min(p_quiz) then raise exception 'saknas'; end if;
  insert into quiz.rum(quiz_id,kod) values(p_quiz,quiz.nykod()) on conflict do nothing;
  select * into r from quiz.rum where quiz_id=p_quiz for update;
  if r.pub is distinct from p_pub or r.egen is distinct from p_egen or (r.slut is null)<>(s is null) or abs(extract(epoch from r.slut-s))>.7 then
    update quiz.rum set pub=p_pub,egen=p_egen,slut=s where quiz_id=p_quiz; perform quiz.rumping(p_quiz); end if;
  return r.kod; end $$;
create function public.mob_lage(p_quiz uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r quiz.rum; begin if not quiz.min(p_quiz) then raise exception 'saknas'; end if;
  select * into r from quiz.rum where quiz_id=p_quiz; if not found then return '{}'; end if;
  return jsonb_build_object('kod',r.kod,'rev',r.rev,'upp',(select coalesce(jsonb_agg(lag),'[]') from quiz.rumlag where quiz_id=p_quiz),
   'svar',(select coalesce(jsonb_object_agg(nyckel,s),'{}') from (select nyckel,jsonb_object_agg(lag,jsonb_build_object('v',val,'l',last,'st',steg)) s from quiz.rumsvar where quiz_id=p_quiz and tid>now()-interval '12 hours' group by nyckel order by max(tid) desc limit 4) x)); end $$;
create function public.mob_slapp(p_quiz uuid,p_lag int) returns void language plpgsql security definer set search_path='' as $$
begin if not quiz.min(p_quiz) then raise exception 'saknas'; end if; delete from quiz.rumlag where quiz_id=p_quiz and (p_lag is null or lag=p_lag); perform quiz.rumping(p_quiz); end $$;
create function public.mob_nykod(p_quiz uuid) returns text language plpgsql security definer set search_path='' as $$
declare k text; begin if not quiz.min(p_quiz) then raise exception 'saknas'; end if; perform quiz.rumping(p_quiz);
 delete from quiz.rumlag where quiz_id=p_quiz; delete from quiz.rumsvar where quiz_id=p_quiz; update quiz.rum set kod=quiz.nykod() where quiz_id=p_quiz returning kod into k; return k; end $$;
create function public.puls() returns int language sql stable set search_path='' as $$ select 1 $$;
revoke all on all functions in schema quiz from public; grant execute on function quiz.bara_med_kod() to supabase_auth_admin;
grant execute on function quiz.quiz_fore(), quiz.quiz_efter() to authenticated; grant usage on schema quiz to authenticated;
revoke all on function public.rum(text,text), public.rum_lag(text,text,int), public.rum_svar(text,text,text,text,boolean), public.mob_pub(uuid,jsonb,jsonb,int), public.mob_lage(uuid), public.mob_slapp(uuid,int), public.mob_nykod(uuid) from public, anon;
grant execute on function public.rum(text,text), public.rum_lag(text,text,int), public.rum_svar(text,text,text,text,boolean) to anon, authenticated;
grant execute on function public.mob_pub(uuid,jsonb,jsonb,int), public.mob_lage(uuid), public.mob_slapp(uuid,int), public.mob_nykod(uuid) to authenticated;
