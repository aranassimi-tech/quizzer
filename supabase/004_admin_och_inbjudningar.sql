-- Ett konto per användare, med roll, spärr och plats för filer
create table public.konton(
  id uuid primary key references auth.users on delete cascade, epost text not null default '',
  admin boolean not null default false, sparrad boolean not null default false,
  kvot_mb int not null default 200 check (kvot_mb between 0 and 5000), inbjudan text not null default '', skapad timestamptz not null default now());
alter table public.konton enable row level security;
revoke all on public.konton from anon, authenticated; grant select on public.konton to authenticated;
create policy eget on public.konton for select to authenticated using (id=(select auth.uid()));
insert into public.konton(id,epost,skapad) select id,coalesce(email,''),created_at from auth.users;
update public.konton set admin=true,kvot_mb=900 where epost='aranassimi@gmail.com';

-- Inbjudningar: koden går att läsa för admin, så att länken kan kopieras igen
alter table quiz.kod add column kod text, add column namn text not null default '', add column antal int not null default 1, add column utgar timestamptz, add column skapad timestamptz not null default now();
update quiz.kod set kvar=0,namn='Första kontot',antal=1;
create or replace function quiz.bara_med_kod() returns trigger language plpgsql security definer set search_path='' as $$
declare n text;
begin
  update quiz.kod set kvar=kvar-1 where hash=quiz.h(upper(trim(coalesce(new.raw_user_meta_data->>'kod','')))) and kvar>0 and (utgar is null or utgar>now()) returning namn into n;
  if not found then raise exception 'Fel inbjudningskod'; end if;
  new.raw_user_meta_data:=(new.raw_user_meta_data-'kod')||jsonb_build_object('inbjudan',n); return new;
end $$;
create function quiz.nytt_konto() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.konton(id,epost,inbjudan) values(new.id,coalesce(new.email,''),coalesce(new.raw_user_meta_data->>'inbjudan','')) on conflict do nothing; return null; end $$;
create trigger nytt_konto after insert on auth.users for each row execute function quiz.nytt_konto();

-- Spärrade konton kommer inte åt något, även om de redan är inloggade
create function quiz.aktiv() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.konton where id=auth.uid() and not sparrad) $$;
create function quiz.ar_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.konton where id=auth.uid() and admin and not sparrad) $$;
create or replace function quiz.min(p_q uuid) returns boolean language sql stable set search_path='' as $$ select quiz.aktiv() and exists(select 1 from public.quiz where id=p_q and agare=auth.uid()) $$;
alter policy egna on public.quiz using (agare=(select auth.uid()) and (select quiz.aktiv())) with check (agare=(select auth.uid()) and (select quiz.aktiv()));
alter policy egna on public.quiz_kopior using ((select quiz.aktiv()) and exists(select 1 from public.quiz q where q.id=quiz_id and q.agare=(select auth.uid())));
alter policy egna on public.media using (agare=(select auth.uid()) and (select quiz.aktiv())) with check (agare=(select auth.uid()) and (select quiz.aktiv()));
create function quiz.media_kvot() returns trigger language plpgsql security definer set search_path='' as $$
declare k int; n bigint;
begin
  if new.storlek<0 then raise exception 'Fel storlek'; end if;
  select kvot_mb into k from public.konton where id=new.agare for update; select coalesce(sum(storlek),0) into n from public.media where agare=new.agare;
  if n+new.storlek>coalesce(k,0)*1048576::bigint then raise exception 'Kontots lagring är full. Be administratören om mer plats.'; end if;
  return new;
end $$;
create trigger media_kvot before insert on public.media for each row execute function quiz.media_kvot();

-- Adminfunktionerna. Alla kontrollerar rollen själva
create function quiz.krav_admin() returns void language plpgsql stable set search_path='' as $$ begin if not quiz.ar_admin() then raise exception 'Bara för administratörer'; end if; end $$;
create function public.adm_lage() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform quiz.krav_admin();
  return jsonb_build_object(
   'konton',(select coalesce(jsonb_agg(jsonb_build_object('id',k.id,'epost',k.epost,'admin',k.admin,'sparrad',k.sparrad,'kvot',k.kvot_mb,'inbjudan',k.inbjudan,'skapad',k.skapad,'senast',u.last_sign_in_at,'bekraftad',u.email_confirmed_at is not null,
      'quiz',(select count(*) from public.quiz q where q.agare=k.id and q.borta is null),'mb',(select round(coalesce(sum(storlek),0)/1048576.0,1) from public.media m where m.agare=k.id)) order by k.admin desc,k.skapad),'[]') from public.konton k join auth.users u on u.id=k.id),
   'inbjudningar',(select coalesce(jsonb_agg(jsonb_build_object('kod',i.kod,'namn',i.namn,'antal',i.antal,'kvar',i.kvar,'utgar',i.utgar,'skapad',i.skapad) order by i.skapad desc),'[]') from quiz.kod i where i.kod is not null));
end $$;
create function public.adm_bjud(p_namn text,p_antal int,p_dagar int) returns text language plpgsql security definer set search_path='' as $$
declare k text:=''; a text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; x int;
begin
  perform quiz.krav_admin();
  while length(k)<10 loop x:=get_byte(extensions.gen_random_bytes(1),0); if x<248 then k:=k||substr(a,1+x%31,1); end if; end loop;
  insert into quiz.kod(hash,kod,namn,antal,kvar,utgar) values(quiz.h(k),k,left(trim(coalesce(p_namn,'')),60),least(50,greatest(1,p_antal)),least(50,greatest(1,p_antal)),case when p_dagar>0 then now()+make_interval(days=>least(365,p_dagar)) end);
  return k;
end $$;
create function public.adm_bjud_bort(p_kod text) returns void language plpgsql security definer set search_path='' as $$ begin perform quiz.krav_admin(); delete from quiz.kod where kod=p_kod; end $$;
create function public.adm_sparra(p_id uuid,p_sparra boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  perform quiz.krav_admin();
  if exists(select 1 from public.konton where id=p_id and admin) then raise exception 'Ett adminkonto går inte att spärra'; end if;
  update public.konton set sparrad=p_sparra where id=p_id; if not found then raise exception 'Kontot finns inte'; end if;
  update auth.users set banned_until=case when p_sparra then '2999-01-01'::timestamptz end where id=p_id;
  if p_sparra then delete from auth.sessions where user_id=p_id; delete from quiz.rum where quiz_id in(select id from public.quiz where agare=p_id); end if;
end $$;
create function public.adm_kvot(p_id uuid,p_mb int) returns void language plpgsql security definer set search_path='' as $$ begin perform quiz.krav_admin(); update public.konton set kvot_mb=least(900,greatest(0,p_mb)) where id=p_id; end $$;
revoke all on all functions in schema quiz from public;
grant execute on function quiz.bara_med_kod(), quiz.nytt_konto() to supabase_auth_admin;
grant execute on function quiz.quiz_fore(), quiz.quiz_efter(), quiz.aktiv(), quiz.media_kvot() to authenticated;
revoke all on function public.adm_lage(), public.adm_bjud(text,int,int), public.adm_bjud_bort(text), public.adm_sparra(uuid,boolean), public.adm_kvot(uuid,int) from public, anon;
grant execute on function public.adm_lage(), public.adm_bjud(text,int,int), public.adm_bjud_bort(text), public.adm_sparra(uuid,boolean), public.adm_kvot(uuid,int) to authenticated;
