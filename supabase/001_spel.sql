-- Quizzer: ett spel, dess frågor, lag och svar. Tabellerna nås bara genom funktionerna längst ner.
create schema if not exists quiz;
create table quiz.games(
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{3,8}$'),
  host_hash text not null,
  title text not null, sub text not null default '', intro text not null default '', bg text not null default '#b3122a',
  v text not null default 'lobby' check (v in ('lobby','q','end')),
  q int not null default 0, s int not null default 0, rs int not null default 0,
  ends timestamptz, rev bigint not null default 1, created_at timestamptz not null default now());
create table quiz.questions(
  game_id uuid not null references quiz.games on delete cascade, i int not null,
  k text not null check (k in ('text','val','ordning')),
  ti text not null, q text not null, o jsonb not null default '[]', a text not null, acc jsonb not null default '[]',
  d text not null default '', src text not null default '', t int not null default 30, tk int not null default 5, gl int not null default 1,
  primary key(game_id,i));
create table quiz.teams(
  game_id uuid not null references quiz.games on delete cascade, i int not null,
  name text not null, start int not null default 0, tok text, primary key(game_id,i));
create table quiz.entries(
  game_id uuid not null references quiz.games on delete cascade, q int not null, team int not null,
  bet int, bl boolean not null default false, ans text, al boolean not null default false, ok boolean,
  primary key(game_id,q,team));
alter table quiz.games enable row level security; alter table quiz.questions enable row level security;
alter table quiz.teams enable row level security; alter table quiz.entries enable row level security;
revoke all on schema quiz from public;

create function quiz.h(t text) returns text language sql immutable set search_path='' as $$ select encode(sha256(convert_to(coalesce(t,''),'UTF8')),'hex') $$;
create function quiz.norm(t text) returns text language sql immutable set search_path='' as $$ select regexp_replace(lower(coalesce(t,'')),'[^a-z0-9åäöéü]','','g') $$;
-- Rätt eller fel: värdens val gäller före den automatiska rättningen
create function quiz.ratt(p_g uuid,p_q int,p_t int) returns boolean language sql stable set search_path='' as $$
  select coalesce(e.ok, quiz.norm(e.ans)<>'' and (quiz.norm(e.ans)=quiz.norm(u.a) or u.acc ? quiz.norm(e.ans)), false)
  from quiz.questions u left join quiz.entries e on e.game_id=u.game_id and e.q=u.i and e.team=p_t
  where u.game_id=p_g and u.i=p_q $$;
-- Poäng räknas alltid fram från början, så att Tillbaka och ändrade domslut blir rätt. Ingen hamnar under 0.
create function quiz.poang(p_g uuid,p_t int,p_n int) returns int language plpgsql stable set search_path='' as $$
declare s int; r record; b int;
begin
  select start into s from quiz.teams where game_id=p_g and i=p_t;
  for r in select u.i,u.tk,u.gl,e.bet from quiz.questions u left join quiz.entries e on e.game_id=u.game_id and e.q=u.i and e.team=p_t
    where u.game_id=p_g and u.i<p_n order by u.i loop
    b:=least(greatest(coalesce(r.bet,r.gl),r.gl), greatest(5,s)); if r.tk>0 then b:=least(b,r.tk); end if;
    s:=greatest(0, s + case when quiz.ratt(p_g,r.i,p_t) then b else -b end);
  end loop; return s;
end $$;
create function quiz.klara(g quiz.games) returns int language sql immutable set search_path='' as $$
  select case when g.v='end' then 100000 when g.v='lobby' then 0 when g.s=3 then g.q+1 else g.q end $$;
create function quiz.andrat(p_g uuid) returns void language plpgsql set search_path='' as $$
declare c text; r bigint;
begin
  update quiz.games set rev=rev+1 where id=p_g returning code,rev into c,r;
  begin perform realtime.send(jsonb_build_object('r',r),'ny','spel:'||c,false); exception when others then null; end;
end $$;

create function quiz.vy(g quiz.games,p_tok text,p_host boolean) returns jsonb language plpgsql stable set search_path='' as $$
declare u quiz.questions; me int; n int:=quiz.klara(g); mx int; r jsonb; tm jsonb;
begin
  select * into u from quiz.questions where game_id=g.id and i=g.q;
  if coalesce(p_tok,'')<>'' then select i into me from quiz.teams where game_id=g.id and tok=quiz.h(p_tok); end if;
  select jsonb_agg(jsonb_build_object('n',t.name,'upp',t.tok is not null)
    || case when p_host or t.i=me or g.v='end' then jsonb_build_object('p',quiz.poang(g.id,t.i,n)) else '{}' end
    || case when p_host then jsonb_build_object('start',t.start) else '{}' end
    || case when g.v='q' then jsonb_build_object('bl',coalesce(e.bl,false),'al',coalesce(e.al,false)) else '{}' end
    || case when g.v='q' and (g.s>=1 or p_host) then jsonb_build_object('bet',coalesce(e.bet,case when g.s>0 then u.gl end)) else '{}' end
    || case when g.v='q' and (g.s>=2 or p_host) then jsonb_build_object('ans',coalesce(e.ans,'')) else '{}' end
    || case when g.v='q' and (g.s=3 or p_host) then jsonb_build_object('ok',quiz.ratt(g.id,g.q,t.i)) else '{}' end
    || case when g.v='q' and g.s=3 then jsonb_build_object('d',quiz.poang(g.id,t.i,n)-quiz.poang(g.id,t.i,n-1)) else '{}' end
    order by t.i) into tm
  from quiz.teams t left join quiz.entries e on e.game_id=g.id and e.q=g.q and e.team=t.i where t.game_id=g.id;
  r:=jsonb_build_object('code',g.code,'title',g.title,'sub',g.sub,'intro',g.intro,'bg',g.bg,'v',g.v,'q',g.q,'s',g.s,'rs',g.rs,'rev',g.rev,
    'n',(select count(*) from quiz.questions where game_id=g.id),'now',extract(epoch from clock_timestamp())*1000,
    'ends',case when g.ends is not null then extract(epoch from g.ends)*1000 end,'teams',tm,'me',me,'host',p_host);
  if g.v='q' then
    r:=r||jsonb_build_object('ti',u.ti,'gl',u.gl,'tk',u.tk,'t',u.t,'k',u.k)
      || case when g.s>=1 or p_host then jsonb_build_object('fr',u.q,'o',u.o) else '{}' end
      || case when g.s=3 or p_host then jsonb_build_object('a',u.a,'d',u.d,'src',u.src) else '{}' end;
    if me is not null then
      mx:=greatest(5,quiz.poang(g.id,me,g.q)); if u.tk>0 then mx:=least(mx,u.tk); end if;
      r:=r||jsonb_build_object('max',mx,'mitt',(select jsonb_build_object('bet',bet,'ans',coalesce(ans,''),'bl',bl,'al',al) from quiz.entries where game_id=g.id and q=g.q and team=me));
    end if;
  end if;
  return r;
end $$;

create function public.hamta(p_code text,p_tok text default null,p_host text default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare g quiz.games;
begin
  select * into g from quiz.games where code=upper(p_code); if not found then return jsonb_build_object('fel','saknas'); end if;
  if p_host is not null and quiz.h(p_host)<>g.host_hash then return jsonb_build_object('fel','nyckel'); end if;
  return quiz.vy(g,p_tok,p_host is not null);
end $$;

create function public.ta_lag(p_code text,p_team int,p_tok text) returns jsonb language plpgsql security definer set search_path='' as $$
declare g quiz.games; k text:=quiz.h(p_tok);
begin
  if length(coalesce(p_tok,''))<16 then return jsonb_build_object('fel','nyckel'); end if;
  select * into g from quiz.games where code=upper(p_code) for update; if not found then return jsonb_build_object('fel','saknas'); end if;
  if p_team is null then update quiz.teams set tok=null where game_id=g.id and tok=k; perform quiz.andrat(g.id);
  else
    update quiz.teams set tok=k where game_id=g.id and i=p_team and (tok is null or tok=k);
    if not found then return quiz.vy(g,p_tok,false)||jsonb_build_object('fel','upptaget'); end if;
    update quiz.teams set tok=null where game_id=g.id and i<>p_team and tok=k; perform quiz.andrat(g.id);
  end if;
  select * into g from quiz.games where id=g.id; return quiz.vy(g,p_tok,false);
end $$;

create function public.skicka(p_code text,p_tok text,p_q int,p_bet int,p_ans text,p_lock boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare g quiz.games; u quiz.questions; m int; mx int; fel text; ping boolean;
begin
  select * into g from quiz.games where code=upper(p_code) for update; if not found then return jsonb_build_object('fel','saknas'); end if;
  select i into m from quiz.teams where game_id=g.id and tok=quiz.h(p_tok); if not found then return quiz.vy(g,null,false)||jsonb_build_object('fel','inget_lag'); end if;
  -- Utkast sparas tyst, bara låsta svar meddelas alla
  ping:=coalesce(p_lock,false) or exists(select 1 from quiz.entries where game_id=g.id and q=p_q and team=m and case when g.s=0 then bl else al end);
  if g.v='q' and g.q=p_q and p_bet is not null and g.s=0 then
    select * into u from quiz.questions where game_id=g.id and i=g.q;
    mx:=greatest(5,quiz.poang(g.id,m,g.q)); if u.tk>0 then mx:=least(mx,u.tk); end if;
    insert into quiz.entries as e(game_id,q,team,bet,bl) values(g.id,g.q,m,least(mx,greatest(u.gl,p_bet)),coalesce(p_lock,false))
      on conflict(game_id,q,team) do update set bet=excluded.bet,bl=excluded.bl;
  elsif g.v='q' and g.q=p_q and p_ans is not null and g.s=1 and (g.ends is null or clock_timestamp()<g.ends+interval '1500 ms') then
    insert into quiz.entries as e(game_id,q,team,ans,al) values(g.id,g.q,m,left(trim(p_ans),80),coalesce(p_lock,false))
      on conflict(game_id,q,team) do update set ans=excluded.ans,al=excluded.al;
  else fel:='for_sent'; end if;
  if fel is null and ping then perform quiz.andrat(g.id); end if;
  select * into g from quiz.games where id=g.id; return quiz.vy(g,p_tok,false)||case when fel is null then '{}' else jsonb_build_object('fel',fel) end;
end $$;

create function public.styr(p_code text,p_host text,p_act text,p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare g quiz.games; n int; tn int; x jsonb; j int;
begin
  select * into g from quiz.games where code=upper(p_code) for update; if not found then return jsonb_build_object('fel','saknas'); end if;
  if quiz.h(p_host)<>g.host_hash then return jsonb_build_object('fel','nyckel'); end if;
  select count(*) into n from quiz.questions where game_id=g.id; select count(*) into tn from quiz.teams where game_id=g.id;
  if p_act in('fram','bak') and (p_data->>'vid') is distinct from concat_ws(':',g.v,g.q,g.s,g.rs) then return quiz.vy(g,null,true); end if;
  if p_act='fram' then
    if g.v='lobby' then g.v:='q';g.q:=0;g.s:=0;
    elsif g.v='q' then
      if g.s<3 then g.s:=g.s+1; elsif g.q+1<n then g.q:=g.q+1;g.s:=0; else g.v:='end';g.rs:=0; end if;
    elsif g.rs<tn then g.rs:=g.rs+1; end if;
  elsif p_act='bak' then
    if g.v='end' then if g.rs>0 then g.rs:=g.rs-1; else g.v:='q';g.q:=n-1;g.s:=3; end if;
    elsif g.v='q' then if g.s>0 then g.s:=g.s-1; elsif g.q>0 then g.q:=g.q-1;g.s:=3; else g.v:='lobby'; end if; end if;
  elsif p_act='tid' then
    if g.v='q' and g.s=1 then g.ends:=greatest(coalesce(g.ends,clock_timestamp()),clock_timestamp())+interval '15 seconds'; end if;
  elsif p_act='dom' and g.v='q' then
    insert into quiz.entries(game_id,q,team,ok) values(g.id,g.q,(p_data->>'lag')::int,(p_data->>'ok')::boolean) on conflict(game_id,q,team) do update set ok=excluded.ok;
  elsif p_act='slapp' then update quiz.teams set tok=null where game_id=g.id and i=(p_data->>'lag')::int;
  elsif p_act='lag' then
    j:=0; for x in select * from jsonb_array_elements(p_data->'lag') loop exit when j>=8;
      insert into quiz.teams(game_id,i,name,start) values(g.id,j,left(coalesce(nullif(trim(x->>'n'),''),'Lag '||(j+1)),24),least(9999,greatest(0,coalesce((x->>'p')::int,0))))
        on conflict(game_id,i) do update set name=excluded.name,start=excluded.start; j:=j+1; end loop;
    if g.v='lobby' and j>=1 then delete from quiz.teams where game_id=g.id and i>=j; delete from quiz.entries where game_id=g.id and team>=j; end if;
  elsif p_act='om' then delete from quiz.entries where game_id=g.id; g.v:='lobby';g.q:=0;g.s:=0;g.rs:=0;
  end if;
  if p_act in('fram','bak','om') then
    if g.v='q' and g.s=1 then select clock_timestamp()+make_interval(secs=>t+1) into g.ends from quiz.questions where game_id=g.id and i=g.q and t>0; if not found then g.ends:=null; end if;
      if p_act='bak' then update quiz.entries set al=false where game_id=g.id and q=g.q; end if;
    else g.ends:=null; end if;
    if p_act='bak' and g.v='q' and g.s=0 then update quiz.entries set bl=false where game_id=g.id and q=g.q; end if;
  end if;
  update quiz.games set v=g.v,q=g.q,s=g.s,rs=g.rs,ends=g.ends where id=g.id; perform quiz.andrat(g.id);
  select * into g from quiz.games where id=g.id; return quiz.vy(g,null,true);
end $$;

revoke all on all functions in schema quiz from public;
revoke all on function public.hamta(text,text,text), public.ta_lag(text,int,text), public.skicka(text,text,int,int,text,boolean), public.styr(text,text,text,jsonb) from public;
grant execute on function public.hamta(text,text,text), public.ta_lag(text,int,text), public.skicka(text,text,int,int,text,boolean), public.styr(text,text,text,jsonb) to anon, authenticated;
