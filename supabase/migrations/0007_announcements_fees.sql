-- ============================================================================
-- Announcements (admin/teacher post, students/parents/teachers/admin read) and
-- fee records (admin records owed/paid, parents view their child's balance).
-- Run after 0001-0006.
-- ============================================================================

create table announcements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete cascade,
  class_id uuid references classes(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);
comment on table announcements is 'A message posted school-wide (class_id null) or to one class.';

create index announcements_school_created_idx on announcements (school_id, created_at desc);
create index announcements_class_created_idx on announcements (class_id, created_at desc);

alter table announcements enable row level security;

-- Admins post/edit/delete anything in their own school (school-wide or per-class).
create policy announcements_admin_all on announcements for all
  using (public.is_admin() and school_id = public.current_school_id())
  with check (public.is_admin() and school_id = public.current_school_id());

-- Teachers can only post/edit/delete announcements tied to a class they teach
-- -- never school-wide (class_id is not null is enforced here).
create policy announcements_teacher_all on announcements for all
  using (class_id is not null and public.is_teacher_of_class(class_id))
  with check (class_id is not null and public.is_teacher_of_class(class_id));

-- Everyone in the school sees school-wide announcements.
create policy announcements_select_schoolwide on announcements for select
  using (class_id is null and school_id = public.current_school_id());

-- Students/parents/teachers see class-specific announcements for classes
-- they're enrolled in, have a child enrolled in, or teach.
create policy announcements_select_class on announcements for select
  using (
    class_id is not null
    and (
      public.is_enrolled_in_class(class_id)
      or public.is_parent_in_class(class_id)
      or public.is_teacher_of_class(class_id)
    )
  );

-- ----------------------------------------------------------------------------

create table fee_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  school_id uuid not null references schools(id) on delete cascade,
  description text not null,
  amount_owed numeric not null default 0,
  amount_paid numeric not null default 0,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table fee_records is 'One fee line item for a student -- what they owe and what has been recorded as paid. No real payment processing, just a record.';

create index fee_records_student_idx on fee_records (student_id);

alter table fee_records enable row level security;

-- Only admins record/edit fees, scoped to their own school.
create policy fee_records_admin_all on fee_records for all
  using (public.is_admin() and school_id = public.current_school_id())
  with check (public.is_admin() and school_id = public.current_school_id());

-- Parents see their own child's fee records (read-only).
create policy fee_records_parent_select on fee_records for select
  using (public.is_parent_of(student_id));
