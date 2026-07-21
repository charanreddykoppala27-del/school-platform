-- ============================================================================
-- Online exams: timing (open/close window + per-attempt time limit),
-- auto-grading for multiple_choice/true_false, teacher grading for
-- short_answer/essay, and the RLS/RPC hardening needed so students can't
-- see correct answers or grading results early, or infer them from a live
-- score while an attempt is still in progress. Run after 0001-0003.
-- ============================================================================

alter table exams add column time_limit_minutes int;
alter table exams add column opens_at timestamptz;
alter table exams add column closes_at timestamptz;

alter table exam_attempts add column feedback text;
alter table exam_attempts add column graded_at timestamptz;

-- ----------------------------------------------------------------------------
-- Let trusted functions below bypass the existing self-grading guard for the
-- one specific case that guard was never meant to block: the system
-- recomputing exam_attempts.score from exam_answers.points_awarded. Every
-- other check in prevent_student_self_grading is untouched.
-- ----------------------------------------------------------------------------

create or replace function public.prevent_student_self_grading()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('app.bypass_grading_guard', true), 'false') = 'true' then
    return new;
  end if;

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

-- Recomputes exam_attempts.score from exam_answers whenever an answer is
-- graded (auto-grade on insert, or a teacher grading a written answer on
-- update) -- but ONLY after the student has submitted. While an attempt is
-- still in progress, score is left untouched (staying null), so a student
-- can't watch it change in real time and infer which answers were correct.
create or replace function public.recompute_exam_attempt_score()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_attempt_id uuid := coalesce(new.attempt_id, old.attempt_id);
begin
  perform set_config('app.bypass_grading_guard', 'true', true);
  update exam_attempts
  set score = (select coalesce(sum(points_awarded), 0) from exam_answers where attempt_id = v_attempt_id)
  where id = v_attempt_id and submitted_at is not null;
  perform set_config('app.bypass_grading_guard', 'false', true);
  return null;
end;
$$;

create trigger trg_recompute_exam_attempt_score
  after insert or update or delete on exam_answers
  for each row execute function public.recompute_exam_attempt_score();

-- ----------------------------------------------------------------------------
-- RLS hardening
-- ----------------------------------------------------------------------------

-- A student may only read their own exam_answers (with is_correct /
-- points_awarded) once they've submitted the attempt -- not while it's still
-- in progress. Everyone else's visibility (parent/teacher/admin) is unchanged.
drop policy if exists answers_select on exam_answers;
create policy answers_select on exam_answers for select
  using (
    exists (
      select 1 from exam_attempts att
      where att.id = exam_answers.attempt_id
        and (
          (att.student_id = auth.uid() and att.submitted_at is not null)
          or public.is_parent_of(att.student_id)
          or exists (select 1 from exams e where e.id = att.exam_id and public.is_teacher_of_class(e.class_id))
          or exists (
            select 1 from exams e join classes c on c.id = e.class_id
            where e.id = att.exam_id and public.is_admin() and c.school_id = public.current_school_id()
          )
        )
    )
  );

-- A student inserting their own answer can never set is_correct/points_awarded
-- directly -- only the SECURITY DEFINER submit_exam_answer() function below
-- (which bypasses RLS) is allowed to grade multiple_choice/true_false answers.
drop policy if exists answers_student_write on exam_answers;
create policy answers_student_write on exam_answers for insert
  with check (
    exists (select 1 from exam_attempts att where att.id = exam_answers.attempt_id and att.student_id = auth.uid())
    and is_correct is null
    and points_awarded is null
  );

-- ----------------------------------------------------------------------------
-- RPC functions -- the only path for a student to take an exam. They run
-- SECURITY DEFINER (bypassing RLS) and do their own authorization checks, so
-- correct_answer is never sent to the client and grading fields can never be
-- forged by calling the tables directly.
-- ----------------------------------------------------------------------------

-- The open/close window only gates STARTING a brand new attempt. Once an
-- attempt exists (in progress or already submitted), the student can always
-- resume or review it -- otherwise a closed window would lock them out of
-- their own finished results. submit_exam_answer() below still separately
-- enforces the window against making further changes.
create or replace function public.start_exam_attempt(p_exam_id uuid)
returns exam_attempts
language plpgsql security definer set search_path = public as $$
declare
  v_exam exams;
  v_attempt exam_attempts;
begin
  select * into v_exam from exams where id = p_exam_id;
  if v_exam.id is null then
    raise exception 'Exam not found.';
  end if;

  if not public.is_enrolled_in_class(v_exam.class_id) then
    raise exception 'You are not enrolled in this class.';
  end if;

  select * into v_attempt from exam_attempts
  where exam_id = p_exam_id and student_id = auth.uid();

  if v_attempt.id is not null then
    return v_attempt;
  end if;

  if v_exam.opens_at is not null and now() < v_exam.opens_at then
    raise exception 'This exam is not open yet.';
  end if;
  if v_exam.closes_at is not null and now() > v_exam.closes_at then
    raise exception 'This exam is closed.';
  end if;

  insert into exam_attempts (exam_id, student_id)
  values (p_exam_id, auth.uid())
  returning * into v_attempt;

  return v_attempt;
end;
$$;

-- Safe question list for an in-progress or completed attempt: never
-- includes correct_answer, and includes the student's own prior answer_text
-- (but not is_correct/points_awarded) so refreshing mid-exam doesn't lose
-- their work.
create or replace function public.get_exam_attempt_questions(p_attempt_id uuid)
returns table (
  question_id uuid,
  question_text text,
  question_type question_type,
  options jsonb,
  points numeric,
  order_index int,
  my_answer text
)
language plpgsql security definer set search_path = public as $$
declare
  v_attempt exam_attempts;
begin
  select * into v_attempt from exam_attempts where id = p_attempt_id;
  if v_attempt.id is null then
    raise exception 'Attempt not found.';
  end if;

  if v_attempt.student_id != auth.uid()
     and not public.is_admin()
     and not exists (
       select 1 from exams e where e.id = v_attempt.exam_id and public.is_teacher_of_class(e.class_id)
     ) then
    raise exception 'Not authorized.';
  end if;

  return query
    select eq.id, eq.question_text, eq.question_type, eq.options, eq.points, eq.order_index,
           ea.answer_text
    from exam_questions eq
    left join exam_answers ea on ea.question_id = eq.id and ea.attempt_id = p_attempt_id
    where eq.exam_id = v_attempt.exam_id
    order by eq.order_index;
end;
$$;

create or replace function public.submit_exam_answer(
  p_attempt_id uuid,
  p_question_id uuid,
  p_answer_text text
)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_attempt exam_attempts;
  v_exam exams;
  v_question exam_questions;
  v_is_correct boolean;
  v_points_awarded numeric;
begin
  select * into v_attempt from exam_attempts where id = p_attempt_id;
  if v_attempt.id is null or v_attempt.student_id != auth.uid() then
    raise exception 'Not authorized.';
  end if;
  if v_attempt.submitted_at is not null then
    raise exception 'This exam has already been submitted.';
  end if;

  select * into v_exam from exams where id = v_attempt.exam_id;
  if v_exam.closes_at is not null and now() > v_exam.closes_at then
    raise exception 'This exam is closed.';
  end if;
  if v_exam.time_limit_minutes is not null
     and now() > v_attempt.started_at + (v_exam.time_limit_minutes || ' minutes')::interval then
    raise exception 'Time is up for this exam.';
  end if;

  select * into v_question from exam_questions
  where id = p_question_id and exam_id = v_attempt.exam_id;
  if v_question.id is null then
    raise exception 'Question not found on this exam.';
  end if;

  if v_question.question_type in ('multiple_choice', 'true_false') then
    v_is_correct := lower(trim(p_answer_text)) = lower(trim(coalesce(v_question.correct_answer, '')));
    v_points_awarded := case when v_is_correct then v_question.points else 0 end;
  else
    v_is_correct := null;
    v_points_awarded := null;
  end if;

  delete from exam_answers
  where attempt_id = p_attempt_id and question_id = p_question_id;

  insert into exam_answers (attempt_id, question_id, answer_text, is_correct, points_awarded)
  values (p_attempt_id, p_question_id, p_answer_text, v_is_correct, v_points_awarded);
end;
$$;

create or replace function public.submit_exam_attempt(p_attempt_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_attempt exam_attempts;
begin
  select * into v_attempt from exam_attempts where id = p_attempt_id;
  if v_attempt.id is null or v_attempt.student_id != auth.uid() then
    raise exception 'Not authorized.';
  end if;

  if v_attempt.submitted_at is null then
    perform set_config('app.bypass_grading_guard', 'true', true);
    update exam_attempts
    set submitted_at = now(),
        score = (select coalesce(sum(points_awarded), 0) from exam_answers where attempt_id = p_attempt_id)
    where id = p_attempt_id;
    perform set_config('app.bypass_grading_guard', 'false', true);
  end if;
end;
$$;
