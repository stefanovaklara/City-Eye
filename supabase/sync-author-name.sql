-- Keep the name on past posts in step with the profile setting.
--
-- The name is copied into each comment, discussion and reply when it is written
-- (see community_guard in community.sql). Without this trigger, turning
-- "show my name" off would only affect new posts: everything already written
-- would keep showing the name, so a user could never become anonymous again.

create or replace function public.sync_author_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  shown text;
begin
  if new.show_name is distinct from old.show_name
     or new.display_name is distinct from old.display_name then
    shown := case when new.show_name then new.display_name else null end;
    update public.report_comments    set author_name = shown where user_id = new.id;
    update public.discussions        set author_name = shown where user_id = new.id;
    update public.discussion_replies set author_name = shown where user_id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function public.sync_author_name() from public, anon, authenticated;

drop trigger if exists profiles_sync_author_name on public.profiles;
create trigger profiles_sync_author_name
  after update on public.profiles
  for each row execute function public.sync_author_name();
