-- Vanlig registrering med e-postbekräftelse, men bara för den som har en inbjudningskod
drop function public.anvand_kod(text); drop function public.aterlamna_kod(text); drop function public.ta_over(uuid);
create or replace function quiz.bara_med_kod() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update quiz.kod set kvar=kvar-1 where hash=quiz.h(upper(trim(coalesce(new.raw_user_meta_data->>'kod','')))) and kvar>0;
  if not found then raise exception 'Fel inbjudningskod'; end if;
  new.raw_user_meta_data:=new.raw_user_meta_data-'kod'; return new;
end $$;
revoke all on function quiz.bara_med_kod() from public; grant execute on function quiz.bara_med_kod() to supabase_auth_admin;
