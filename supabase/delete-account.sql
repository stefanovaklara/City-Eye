-- CityEye: let a signed-in person delete their own profile.
-- NOT applied yet. Run once in Supabase → SQL Editor (or as migration "delete_my_account")
-- after user-profiles.sql, community.sql and follows-notifications.sql.
--
-- What happens when someone deletes their profile:
--   * profile, report ownership links, follows, notifications and flags → deleted (on delete cascade)
--   * their comments, discussions and replies stay, but without a name (user_id → null, author_name cleared)
--   * their reports stay public; reports never stored a name
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  update public.report_comments set author_name = null where user_id = uid;
  update public.discussions set author_name = null where user_id = uid;
  update public.discussion_replies set author_name = null where user_id = uid;

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
