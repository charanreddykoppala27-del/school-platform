-- ============================================================================
-- Syllabus as a shared curriculum per (school, grade, subject) instead of
-- per class section — e.g. every "5th Grade Math" section at a school shares
-- one syllabus of units and lessons. Run after 0001 and 0002.
-- ============================================================================

create table syllabi (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  grade_level_id smallint not null references grade_levels(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (school_id, subject_id, grade_level_id)
);
comment on table syllabi is 'The master curriculum for one grade+subject at a school, shared by every class section that teaches that grade and subject.';

-- syllabus_units used to hang off a single class; now they hang off the
-- shared syllabus instead. Drop the old class-based policies FIRST -- they
-- reference class_id, so Postgres won't let the column go while they exist.
drop policy if exists units_admin_all on syllabus_units;
drop policy if exists units_teacher_all on syllabus_units;
drop policy if exists units_student_select on syllabus_units;
drop policy if exists units_parent_select on syllabus_units;
drop policy if exists unit_standards_select on unit_standards;
drop policy if exists unit_standards_write on unit_standards;
drop policy if exists lessons_select on lessons;
drop policy if exists lessons_write on lessons;

alter table syllabus_units add column syllabus_id uuid references syllabi(id) on delete cascade;
alter table syllabus_units drop column class_id;
alter table syllabus_units alter column syllabus_id set not null;

-- lessons: split the old free-form "content" into "description" +
-- "objectives", drop the single resource_url in favor of lesson_resources
-- (a lesson can have several attached files/links), and add order_index so
-- lessons within a unit can be reordered.
alter table lessons rename column content to description;
alter table lessons add column objectives text;
alter table lessons drop column resource_url;
alter table lessons add column order_index int not null default 0;

create table lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references lessons(id) on delete cascade,
  label text not null,
  url text not null,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);
comment on table lesson_resources is 'A file or link attached to a lesson, e.g. a worksheet PDF or a video link.';

-- ----------------------------------------------------------------------------
-- HELPER FUNCTION
-- ----------------------------------------------------------------------------

create or replace function public.can_edit_curriculum()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role in ('admin', 'teacher')
  );
$$;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------

alter table syllabi enable row level security;
alter table lesson_resources enable row level security;

-- syllabi: curriculum content isn't sensitive — anyone signed in at the
-- school can read it; only admins/teachers at that school can write it.
create policy syllabi_select on syllabi for select
  using (school_id = public.current_school_id());
create policy syllabi_write on syllabi for all
  using (school_id = public.current_school_id() and public.can_edit_curriculum())
  with check (school_id = public.current_school_id() and public.can_edit_curriculum());

-- syllabus_units: the old class-based policies were already dropped above.
create policy units_select on syllabus_units for select
  using (
    exists (
      select 1 from syllabi s
      where s.id = syllabus_units.syllabus_id and s.school_id = public.current_school_id()
    )
  );
create policy units_write on syllabus_units for all
  using (
    exists (
      select 1 from syllabi s
      where s.id = syllabus_units.syllabus_id
        and s.school_id = public.current_school_id()
        and public.can_edit_curriculum()
    )
  )
  with check (
    exists (
      select 1 from syllabi s
      where s.id = syllabus_units.syllabus_id
        and s.school_id = public.current_school_id()
        and public.can_edit_curriculum()
    )
  );

-- unit_standards: visibility/write follows the parent unit's syllabus.
create policy unit_standards_select on unit_standards for select
  using (
    exists (
      select 1 from syllabus_units u join syllabi s on s.id = u.syllabus_id
      where u.id = unit_standards.unit_id and s.school_id = public.current_school_id()
    )
  );
create policy unit_standards_write on unit_standards for all
  using (
    exists (
      select 1 from syllabus_units u join syllabi s on s.id = u.syllabus_id
      where u.id = unit_standards.unit_id
        and s.school_id = public.current_school_id()
        and public.can_edit_curriculum()
    )
  )
  with check (
    exists (
      select 1 from syllabus_units u join syllabi s on s.id = u.syllabus_id
      where u.id = unit_standards.unit_id
        and s.school_id = public.current_school_id()
        and public.can_edit_curriculum()
    )
  );

-- lessons: visibility/write follows the parent unit's syllabus.
create policy lessons_select on lessons for select
  using (
    exists (
      select 1 from syllabus_units u join syllabi s on s.id = u.syllabus_id
      where u.id = lessons.unit_id and s.school_id = public.current_school_id()
    )
  );
create policy lessons_write on lessons for all
  using (
    exists (
      select 1 from syllabus_units u join syllabi s on s.id = u.syllabus_id
      where u.id = lessons.unit_id
        and s.school_id = public.current_school_id()
        and public.can_edit_curriculum()
    )
  )
  with check (
    exists (
      select 1 from syllabus_units u join syllabi s on s.id = u.syllabus_id
      where u.id = lessons.unit_id
        and s.school_id = public.current_school_id()
        and public.can_edit_curriculum()
    )
  );

-- lesson_resources: visibility/write follows the parent lesson.
create policy lesson_resources_select on lesson_resources for select
  using (
    exists (
      select 1 from lessons l
      join syllabus_units u on u.id = l.unit_id
      join syllabi s on s.id = u.syllabus_id
      where l.id = lesson_resources.lesson_id and s.school_id = public.current_school_id()
    )
  );
create policy lesson_resources_write on lesson_resources for all
  using (
    exists (
      select 1 from lessons l
      join syllabus_units u on u.id = l.unit_id
      join syllabi s on s.id = u.syllabus_id
      where l.id = lesson_resources.lesson_id
        and s.school_id = public.current_school_id()
        and public.can_edit_curriculum()
    )
  )
  with check (
    exists (
      select 1 from lessons l
      join syllabus_units u on u.id = l.unit_id
      join syllabi s on s.id = u.syllabus_id
      where l.id = lesson_resources.lesson_id
        and s.school_id = public.current_school_id()
        and public.can_edit_curriculum()
    )
  );
