-- ============================================================================
-- Let an admin see and manage profiles that haven't been assigned to a
-- school yet. Every new signup starts with school_id = null (the
-- handle_new_user trigger doesn't set it), so the original
-- profiles_admin_* policies — which only matched school_id = current
-- school — hid brand-new signups from every admin. Run once in the
-- Supabase SQL Editor, after 0001_k12_schema.sql.
-- ============================================================================

drop policy if exists profiles_admin_select on profiles;
create policy profiles_admin_select on profiles for select
  using (public.is_admin() and (school_id = public.current_school_id() or school_id is null));

drop policy if exists profiles_admin_update on profiles;
create policy profiles_admin_update on profiles for update
  using (public.is_admin() and (school_id = public.current_school_id() or school_id is null));

drop policy if exists profiles_admin_delete on profiles;
create policy profiles_admin_delete on profiles for delete
  using (public.is_admin() and (school_id = public.current_school_id() or school_id is null));
