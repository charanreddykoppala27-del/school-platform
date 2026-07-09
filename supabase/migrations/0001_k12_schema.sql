-- ============================================================================
-- K-12 School Platform — Database Schema + Row Level Security
-- Run this once in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- ENUM TYPES
-- ----------------------------------------------------------------------------

create type user_role as enum ('admin', 'teacher', 'student', 'parent');
create type enrollment_status as enum ('active', 'dropped', 'completed');
create type attendance_status as enum ('present', 'absent', 'tardy', 'excused');
create type question_type as enum ('multiple_choice', 'true_false', 'short_answer', 'essay');
create type guardian_relationship as enum ('mother', 'father', 'guardian', 'other');

-- ----------------------------------------------------------------------------
-- TABLES
-- ----------------------------------------------------------------------------

create table schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  district text,
  address text,
  created_at timestamptz not null default now()
);
comment on table schools is 'Each row is one physical/virtual school in the district.';

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid references schools(id) on delete set null,
  role user_role not null default 'student',
  full_name text,
  email text,
  created_at timestamptz not null default now()
);
comment on table profiles is 'One row per logged-in person (admin, teacher, student, or parent), linked 1-to-1 with Supabase auth.';

create table grade_levels (
  id smallint primary key,
  code text not null unique,
  label text not null
);
comment on table grade_levels is 'The 13 grade levels from Kindergarten (0) through 12th grade.';

create table subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);
comment on table subjects is 'School subjects such as Math, English Language Arts, and Science.';

create table standards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text not null,
  subject_id uuid references subjects(id) on delete set null,
  grade_level_id smallint references grade_levels(id) on delete set null
);
comment on table standards is 'Common Core standard codes and descriptions that lessons and units can be aligned to.';

create table classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  grade_level_id smallint references grade_levels(id) on delete set null,
  teacher_id uuid references profiles(id) on delete set null,
  name text not null,
  school_year text not null,
  period text,
  created_at timestamptz not null default now()
);
comment on table classes is 'A single class/course section, e.g. "5th Grade Math - Period 3", taught by one teacher.';

create table enrollments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  status enrollment_status not null default 'active',
  enrolled_at date not null default current_date,
  unique (class_id, student_id)
);
comment on table enrollments is 'Links a student to a class they are taking.';

create table syllabus_units (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  title text not null,
  description text,
  order_index int not null default 0,
  start_date date,
  end_date date
);
comment on table syllabus_units is 'A teaching unit within a class, e.g. "Unit 3: Fractions", taught over several weeks.';

create table unit_standards (
  unit_id uuid not null references syllabus_units(id) on delete cascade,
  standard_id uuid not null references standards(id) on delete cascade,
  primary key (unit_id, standard_id)
);
comment on table unit_standards is 'Links a syllabus unit to every Common Core standard it covers.';

create table lessons (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references syllabus_units(id) on delete cascade,
  title text not null,
  content text,
  resource_url text,
  lesson_date date,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table lessons is 'A single lesson or material (notes, slides, video link) that belongs to a syllabus unit.';

create table assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  unit_id uuid references syllabus_units(id) on delete set null,
  title text not null,
  description text,
  due_date timestamptz,
  max_points numeric not null default 100,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table assignments is 'Homework or classwork given to a class, with a due date and a max score.';

create table exams (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  unit_id uuid references syllabus_units(id) on delete set null,
  title text not null,
  exam_date timestamptz,
  max_points numeric not null default 100,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table exams is 'A test or quiz given to a class.';

create table exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  question_text text not null,
  question_type question_type not null default 'multiple_choice',
  options jsonb,
  correct_answer text,
  points numeric not null default 1,
  order_index int not null default 0
);
comment on table exam_questions is 'One question that belongs to an exam, including its correct answer for grading.';

create table assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  content text,
  file_url text,
  submitted_at timestamptz,
  score numeric,
  feedback text,
  graded_by uuid references profiles(id) on delete set null,
  graded_at timestamptz,
  unique (assignment_id, student_id)
);
comment on table assignment_submissions is 'What a student turned in for an assignment, plus its score and feedback once graded.';

create table exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric,
  graded_by uuid references profiles(id) on delete set null,
  unique (exam_id, student_id)
);
comment on table exam_attempts is 'One student''s attempt at an exam, including their final score.';

create table exam_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references exam_attempts(id) on delete cascade,
  question_id uuid not null references exam_questions(id) on delete cascade,
  answer_text text,
  is_correct boolean,
  points_awarded numeric,
  unique (attempt_id, question_id)
);
comment on table exam_answers is 'The student''s answer to one exam question within an attempt, and how it was scored.';

create table attendance (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  date date not null default current_date,
  status attendance_status not null default 'present',
  recorded_by uuid references profiles(id) on delete set null,
  unique (class_id, student_id, date)
);
comment on table attendance is 'Whether a student was present, absent, tardy, or excused in a class on a given day.';

create table parent_student_links (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references profiles(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  relationship guardian_relationship not null default 'guardian',
  unique (parent_id, student_id)
);
comment on table parent_student_links is 'Connects a parent/guardian account to their child''s student account.';

-- ----------------------------------------------------------------------------
-- HELPER FUNCTIONS (used inside RLS policies — SECURITY DEFINER lets them
-- read `profiles` without re-triggering RLS and causing infinite recursion)
-- ----------------------------------------------------------------------------

create or replace function public.current_role_name()
returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function public.current_school_id()
returns uuid
language sql stable security definer set search_path = public as $$
  select school_id from profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_teacher_of_class(target_class_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from classes where id = target_class_id and teacher_id = auth.uid());
$$;

create or replace function public.is_enrolled_in_class(target_class_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from enrollments
    where class_id = target_class_id and student_id = auth.uid() and status = 'active'
  );
$$;

create or replace function public.is_parent_of(target_student_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from parent_student_links
    where parent_id = auth.uid() and student_id = target_student_id
  );
$$;

create or replace function public.is_parent_in_class(target_class_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from enrollments e
    join parent_student_links psl on psl.student_id = e.student_id
    where e.class_id = target_class_id and psl.parent_id = auth.uid() and e.status = 'active'
  );
$$;

-- ----------------------------------------------------------------------------
-- TRIGGERS
-- ----------------------------------------------------------------------------

-- Auto-create a profile row whenever someone signs up through Supabase Auth.
-- Everyone starts as 'student' — an admin must promote teachers/parents/admins
-- afterward. This is what keeps people from signing up as their own admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), 'student');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Stop non-admins from promoting themselves or switching their own school.
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only an admin can change a user role.';
    end if;
    if new.school_id is distinct from old.school_id then
      raise exception 'Only an admin can change a user''s school.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_prevent_profile_privilege_escalation
  before update on profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- Stop students from grading their own work.
create or replace function public.prevent_student_self_grading()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.current_role_name() = 'student' then
    if TG_TABLE_NAME = 'assignment_submissions' then
      if new.score is distinct from old.score
         or new.feedback is distinct from old.feedback
         or new.graded_by is distinct from old.graded_by
         or new.graded_at is distinct from old.graded_at then
        raise exception 'Students cannot set their own grade or feedback.';
      end if;
    elsif TG_TABLE_NAME = 'exam_attempts' then
      if new.score is distinct from old.score or new.graded_by is distinct from old.graded_by then
        raise exception 'Students cannot set their own exam score.';
      end if;
    elsif TG_TABLE_NAME = 'exam_answers' then
      if new.is_correct is distinct from old.is_correct
         or new.points_awarded is distinct from old.points_awarded then
        raise exception 'Students cannot grade their own answers.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_guard_assignment_submissions
  before update on assignment_submissions
  for each row execute function public.prevent_student_self_grading();

create trigger trg_guard_exam_attempts
  before update on exam_attempts
  for each row execute function public.prevent_student_self_grading();

create trigger trg_guard_exam_answers
  before update on exam_answers
  for each row execute function public.prevent_student_self_grading();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------

alter table schools enable row level security;
alter table profiles enable row level security;
alter table grade_levels enable row level security;
alter table subjects enable row level security;
alter table standards enable row level security;
alter table classes enable row level security;
alter table enrollments enable row level security;
alter table syllabus_units enable row level security;
alter table unit_standards enable row level security;
alter table lessons enable row level security;
alter table assignments enable row level security;
alter table exams enable row level security;
alter table exam_questions enable row level security;
alter table assignment_submissions enable row level security;
alter table exam_attempts enable row level security;
alter table exam_answers enable row level security;
alter table attendance enable row level security;
alter table parent_student_links enable row level security;

-- schools: everyone can see their own school; only admins can edit it.
create policy schools_select on schools for select
  using (id = public.current_school_id());
create policy schools_admin_update on schools for update
  using (public.is_admin() and id = public.current_school_id());

-- profiles
create policy profiles_self_select on profiles for select
  using (id = auth.uid());
create policy profiles_admin_select on profiles for select
  using (public.is_admin() and school_id = public.current_school_id());
create policy profiles_teacher_select_students on profiles for select
  using (
    public.current_role_name() = 'teacher'
    and exists (
      select 1 from enrollments e join classes c on c.id = e.class_id
      where c.teacher_id = auth.uid() and e.student_id = profiles.id
    )
  );
create policy profiles_parent_select_children on profiles for select
  using (public.is_parent_of(profiles.id));
create policy profiles_self_update on profiles for update
  using (id = auth.uid());
create policy profiles_admin_update on profiles for update
  using (public.is_admin() and school_id = public.current_school_id());
create policy profiles_admin_delete on profiles for delete
  using (public.is_admin() and school_id = public.current_school_id());

-- grade_levels, subjects, standards: reference data, readable by any logged-in user,
-- editable only by admins (they're the same for every school).
create policy grade_levels_select on grade_levels for select using (auth.uid() is not null);
create policy grade_levels_admin_write on grade_levels for all
  using (public.is_admin()) with check (public.is_admin());

create policy subjects_select on subjects for select using (auth.uid() is not null);
create policy subjects_admin_write on subjects for all
  using (public.is_admin()) with check (public.is_admin());

create policy standards_select on standards for select using (auth.uid() is not null);
create policy standards_admin_write on standards for all
  using (public.is_admin()) with check (public.is_admin());

-- classes
create policy classes_admin_all on classes for all
  using (public.is_admin() and school_id = public.current_school_id())
  with check (public.is_admin() and school_id = public.current_school_id());
create policy classes_teacher_select on classes for select
  using (teacher_id = auth.uid());
create policy classes_teacher_write on classes for insert
  with check (teacher_id = auth.uid() and school_id = public.current_school_id());
create policy classes_teacher_update on classes for update
  using (teacher_id = auth.uid());
create policy classes_student_select on classes for select
  using (public.is_enrolled_in_class(id));
create policy classes_parent_select on classes for select
  using (public.is_parent_in_class(id));

-- enrollments
create policy enrollments_admin_all on enrollments for all
  using (
    public.is_admin()
    and exists (select 1 from classes c where c.id = enrollments.class_id and c.school_id = public.current_school_id())
  )
  with check (
    public.is_admin()
    and exists (select 1 from classes c where c.id = enrollments.class_id and c.school_id = public.current_school_id())
  );
create policy enrollments_teacher_all on enrollments for all
  using (public.is_teacher_of_class(class_id)) with check (public.is_teacher_of_class(class_id));
create policy enrollments_student_select on enrollments for select
  using (student_id = auth.uid());
create policy enrollments_parent_select on enrollments for select
  using (public.is_parent_of(student_id));

-- syllabus_units
create policy units_admin_all on syllabus_units for all
  using (
    public.is_admin()
    and exists (select 1 from classes c where c.id = syllabus_units.class_id and c.school_id = public.current_school_id())
  )
  with check (
    public.is_admin()
    and exists (select 1 from classes c where c.id = syllabus_units.class_id and c.school_id = public.current_school_id())
  );
create policy units_teacher_all on syllabus_units for all
  using (public.is_teacher_of_class(class_id)) with check (public.is_teacher_of_class(class_id));
create policy units_student_select on syllabus_units for select
  using (public.is_enrolled_in_class(class_id));
create policy units_parent_select on syllabus_units for select
  using (public.is_parent_in_class(class_id));

-- unit_standards (visibility follows the parent unit)
create policy unit_standards_select on unit_standards for select
  using (
    exists (
      select 1 from syllabus_units u
      where u.id = unit_standards.unit_id
        and (
          public.is_admin()
          or public.is_teacher_of_class(u.class_id)
          or public.is_enrolled_in_class(u.class_id)
          or public.is_parent_in_class(u.class_id)
        )
    )
  );
create policy unit_standards_write on unit_standards for all
  using (
    exists (
      select 1 from syllabus_units u join classes c on c.id = u.class_id
      where u.id = unit_standards.unit_id
        and (
          (public.is_admin() and c.school_id = public.current_school_id())
          or public.is_teacher_of_class(u.class_id)
        )
    )
  );

-- lessons (visibility follows the parent unit's class)
create policy lessons_select on lessons for select
  using (
    exists (
      select 1 from syllabus_units u
      where u.id = lessons.unit_id
        and (
          public.is_admin()
          or public.is_teacher_of_class(u.class_id)
          or public.is_enrolled_in_class(u.class_id)
          or public.is_parent_in_class(u.class_id)
        )
    )
  );
create policy lessons_write on lessons for all
  using (
    exists (
      select 1 from syllabus_units u join classes c on c.id = u.class_id
      where u.id = lessons.unit_id
        and (
          (public.is_admin() and c.school_id = public.current_school_id())
          or public.is_teacher_of_class(u.class_id)
        )
    )
  );

-- assignments
create policy assignments_admin_all on assignments for all
  using (
    public.is_admin()
    and exists (select 1 from classes c where c.id = assignments.class_id and c.school_id = public.current_school_id())
  )
  with check (
    public.is_admin()
    and exists (select 1 from classes c where c.id = assignments.class_id and c.school_id = public.current_school_id())
  );
create policy assignments_teacher_all on assignments for all
  using (public.is_teacher_of_class(class_id)) with check (public.is_teacher_of_class(class_id));
create policy assignments_student_select on assignments for select
  using (public.is_enrolled_in_class(class_id));
create policy assignments_parent_select on assignments for select
  using (public.is_parent_in_class(class_id));

-- exams
create policy exams_admin_all on exams for all
  using (
    public.is_admin()
    and exists (select 1 from classes c where c.id = exams.class_id and c.school_id = public.current_school_id())
  )
  with check (
    public.is_admin()
    and exists (select 1 from classes c where c.id = exams.class_id and c.school_id = public.current_school_id())
  );
create policy exams_teacher_all on exams for all
  using (public.is_teacher_of_class(class_id)) with check (public.is_teacher_of_class(class_id));
create policy exams_student_select on exams for select
  using (public.is_enrolled_in_class(class_id));
create policy exams_parent_select on exams for select
  using (public.is_parent_in_class(class_id));

-- exam_questions: intentionally admin + teacher ONLY. Students never read this
-- table directly (it holds the correct answers) — an exam-taking screen should
-- fetch questions through a server-side function that hides `correct_answer`.
create policy exam_questions_admin_all on exam_questions for all
  using (
    exists (
      select 1 from exams e join classes c on c.id = e.class_id
      where e.id = exam_questions.exam_id and public.is_admin() and c.school_id = public.current_school_id()
    )
  );
create policy exam_questions_teacher_all on exam_questions for all
  using (
    exists (
      select 1 from exams e where e.id = exam_questions.exam_id
        and public.is_teacher_of_class(e.class_id)
    )
  );

-- assignment_submissions
create policy submissions_admin_all on assignment_submissions for all
  using (
    exists (
      select 1 from assignments a join classes c on c.id = a.class_id
      where a.id = assignment_submissions.assignment_id and public.is_admin() and c.school_id = public.current_school_id()
    )
  )
  with check (
    exists (
      select 1 from assignments a join classes c on c.id = a.class_id
      where a.id = assignment_submissions.assignment_id and public.is_admin() and c.school_id = public.current_school_id()
    )
  );
create policy submissions_teacher_all on assignment_submissions for all
  using (
    exists (
      select 1 from assignments a where a.id = assignment_submissions.assignment_id
        and public.is_teacher_of_class(a.class_id)
    )
  );
create policy submissions_student_select on assignment_submissions for select
  using (student_id = auth.uid());
create policy submissions_student_insert on assignment_submissions for insert
  with check (student_id = auth.uid());
create policy submissions_student_update on assignment_submissions for update
  using (student_id = auth.uid());
create policy submissions_parent_select on assignment_submissions for select
  using (public.is_parent_of(student_id));

-- exam_attempts
create policy attempts_teacher_all on exam_attempts for all
  using (
    exists (select 1 from exams e where e.id = exam_attempts.exam_id and public.is_teacher_of_class(e.class_id))
  );
create policy attempts_admin_all on exam_attempts for all
  using (
    exists (
      select 1 from exams e join classes c on c.id = e.class_id
      where e.id = exam_attempts.exam_id and public.is_admin() and c.school_id = public.current_school_id()
    )
  )
  with check (
    exists (
      select 1 from exams e join classes c on c.id = e.class_id
      where e.id = exam_attempts.exam_id and public.is_admin() and c.school_id = public.current_school_id()
    )
  );
create policy attempts_student_select on exam_attempts for select
  using (student_id = auth.uid());
create policy attempts_student_insert on exam_attempts for insert
  with check (student_id = auth.uid());
create policy attempts_student_update on exam_attempts for update
  using (student_id = auth.uid());
create policy attempts_parent_select on exam_attempts for select
  using (public.is_parent_of(student_id));

-- exam_answers (visibility/write follows the parent attempt)
create policy answers_select on exam_answers for select
  using (
    exists (
      select 1 from exam_attempts att
      where att.id = exam_answers.attempt_id
        and (
          att.student_id = auth.uid()
          or public.is_parent_of(att.student_id)
          or exists (select 1 from exams e where e.id = att.exam_id and public.is_teacher_of_class(e.class_id))
          or exists (
            select 1 from exams e join classes c on c.id = e.class_id
            where e.id = att.exam_id and public.is_admin() and c.school_id = public.current_school_id()
          )
        )
    )
  );
create policy answers_student_write on exam_answers for insert
  with check (
    exists (select 1 from exam_attempts att where att.id = exam_answers.attempt_id and att.student_id = auth.uid())
  );
create policy answers_student_update on exam_answers for update
  using (
    exists (select 1 from exam_attempts att where att.id = exam_answers.attempt_id and att.student_id = auth.uid())
  );
create policy answers_teacher_update on exam_answers for update
  using (
    exists (
      select 1 from exam_attempts att join exams e on e.id = att.exam_id
      where att.id = exam_answers.attempt_id and public.is_teacher_of_class(e.class_id)
    )
  );
create policy answers_admin_all on exam_answers for all
  using (
    exists (
      select 1 from exam_attempts att join exams e on e.id = att.exam_id join classes c on c.id = e.class_id
      where att.id = exam_answers.attempt_id and public.is_admin() and c.school_id = public.current_school_id()
    )
  )
  with check (
    exists (
      select 1 from exam_attempts att join exams e on e.id = att.exam_id join classes c on c.id = e.class_id
      where att.id = exam_answers.attempt_id and public.is_admin() and c.school_id = public.current_school_id()
    )
  );

-- attendance
create policy attendance_admin_all on attendance for all
  using (
    public.is_admin()
    and exists (select 1 from classes c where c.id = attendance.class_id and c.school_id = public.current_school_id())
  )
  with check (
    public.is_admin()
    and exists (select 1 from classes c where c.id = attendance.class_id and c.school_id = public.current_school_id())
  );
create policy attendance_teacher_all on attendance for all
  using (public.is_teacher_of_class(class_id)) with check (public.is_teacher_of_class(class_id));
create policy attendance_student_select on attendance for select
  using (student_id = auth.uid());
create policy attendance_parent_select on attendance for select
  using (public.is_parent_of(student_id));

-- parent_student_links
create policy links_admin_all on parent_student_links for all
  using (
    public.is_admin()
    and exists (select 1 from profiles p where p.id = parent_student_links.student_id and p.school_id = public.current_school_id())
  )
  with check (
    public.is_admin()
    and exists (select 1 from profiles p where p.id = parent_student_links.student_id and p.school_id = public.current_school_id())
  );
create policy links_parent_select on parent_student_links for select
  using (parent_id = auth.uid());
create policy links_student_select on parent_student_links for select
  using (student_id = auth.uid());

-- ----------------------------------------------------------------------------
-- SEED DATA
-- ----------------------------------------------------------------------------

insert into grade_levels (id, code, label) values
  (0, 'K', 'Kindergarten'),
  (1, '1', '1st Grade'), (2, '2', '2nd Grade'), (3, '3', '3rd Grade'),
  (4, '4', '4th Grade'), (5, '5', '5th Grade'), (6, '6', '6th Grade'),
  (7, '7', '7th Grade'), (8, '8', '8th Grade'), (9, '9', '9th Grade'),
  (10, '10', '10th Grade'), (11, '11', '11th Grade'), (12, '12', '12th Grade');

insert into subjects (name) values
  ('English Language Arts'), ('Mathematics'), ('Science'),
  ('Social Studies'), ('Physical Education'), ('Art'), ('Music'), ('World Language');

-- A handful of real Common Core codes as examples so you can see the format.
-- Import the full standards set later (many free CSV/JSON sources exist).
insert into standards (code, description, subject_id, grade_level_id)
select 'CCSS.MATH.CONTENT.3.OA.A.1', 'Interpret products of whole numbers.', s.id, 3
from subjects s where s.name = 'Mathematics'
union all
select 'CCSS.MATH.CONTENT.5.NF.B.3', 'Interpret a fraction as division of the numerator by the denominator.', s.id, 5
from subjects s where s.name = 'Mathematics'
union all
select 'CCSS.MATH.CONTENT.8.EE.A.1', 'Know and apply the properties of integer exponents.', s.id, 8
from subjects s where s.name = 'Mathematics'
union all
select 'CCSS.ELA-LITERACY.RL.3.1', 'Ask and answer questions to demonstrate understanding of a text.', s.id, 3
from subjects s where s.name = 'English Language Arts'
union all
select 'CCSS.ELA-LITERACY.RI.5.2', 'Determine two or more main ideas of a text.', s.id, 5
from subjects s where s.name = 'English Language Arts'
union all
select 'CCSS.ELA-LITERACY.W.8.1', 'Write arguments to support claims with clear reasons and relevant evidence.', s.id, 8
from subjects s where s.name = 'English Language Arts';
