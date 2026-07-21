-- ============================================================================
-- Negative marking: a question can now dock points for a wrong auto-graded
-- answer, not just award 0. negative_points defaults to 0, so every existing
-- question keeps its current behavior (wrong = 0) unless a teacher sets it.
-- Run after 0001-0004.
-- ============================================================================

alter table exam_questions add column negative_points numeric not null default 0;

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
    v_points_awarded := case when v_is_correct then v_question.points else -v_question.negative_points end;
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
