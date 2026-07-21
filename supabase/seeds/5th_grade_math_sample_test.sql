-- ============================================================================
-- Seeds a "5th Grade Math — Sample Test" exam: 25 multiple-choice questions
-- covering all 5 CCSS 5th-grade math domains (Operations & Algebraic
-- Thinking, Number & Operations in Base Ten, Fractions, Measurement & Data,
-- Geometry). Scoring: +4 for correct, -1 for wrong (unanswered = 0), so a
-- perfect score is 25 x 4 = 100. Requires 0005_exam_negative_marking.sql.
--
-- Finds (or creates) a 5th Grade Math class at your school, then attaches
-- the exam to it. Safe to run once; re-running creates a second exam.
-- ============================================================================

do $$
declare
  v_school_id uuid;
  v_subject_id uuid;
  v_class_id uuid;
  v_exam_id uuid;
begin
  select id into v_school_id from schools limit 1;
  select id into v_subject_id from subjects where name = 'Mathematics';

  select id into v_class_id from classes
  where school_id = v_school_id and subject_id = v_subject_id and grade_level_id = 5
  limit 1;

  if v_class_id is null then
    insert into classes (school_id, subject_id, grade_level_id, name, school_year)
    values (v_school_id, v_subject_id, 5, '5th Grade Math', '2026-2027')
    returning id into v_class_id;
  end if;

  insert into exams (class_id, title, max_points)
  values (v_class_id, '5th Grade Math — Sample Test', 100)
  returning id into v_exam_id;

  insert into exam_questions
    (exam_id, question_text, question_type, options, correct_answer, points, negative_points, order_index)
  values
    (v_exam_id, 'A school ordered 24 boxes of pencils, with 36 pencils in each box. How many pencils are there in total?', 'multiple_choice', '["864","756","900","792"]'::jsonb, '864', 4, 1, 1),
    (v_exam_id, '720 apples are divided equally among 15 baskets. How many apples go in each basket?', 'multiple_choice', '["48","45","50","52"]'::jsonb, '48', 4, 1, 2),
    (v_exam_id, 'Which decimal has the greatest value?', 'multiple_choice', '["0.45","0.5","0.405","0.045"]'::jsonb, '0.5', 4, 1, 3),
    (v_exam_id, 'Maria bought a notebook for $3.75 and a pen for $1.50. How much did she spend in total?', 'multiple_choice', '["$5.25","$5.15","$4.25","$5.35"]'::jsonb, '$5.25', 4, 1, 4),
    (v_exam_id, 'A runner finished a race in 12.8 seconds less than her previous time of 45.3 seconds. What was her new time?', 'multiple_choice', '["32.5","33.5","32.4","34.5"]'::jsonb, '32.5', 4, 1, 5),
    (v_exam_id, 'What is 1/4 + 1/6?', 'multiple_choice', '["5/12","1/5","2/10","7/12"]'::jsonb, '5/12', 4, 1, 6),
    (v_exam_id, 'What is 3/5 - 1/4?', 'multiple_choice', '["7/20","2/9","1/20","3/20"]'::jsonb, '7/20', 4, 1, 7),
    (v_exam_id, 'What is 2/3 x 3/4?', 'multiple_choice', '["1/2","5/7","6/7","2/3"]'::jsonb, '1/2', 4, 1, 8),
    (v_exam_id, 'What is 1/2 divided by 4?', 'multiple_choice', '["1/8","2","4/2","1/6"]'::jsonb, '1/8', 4, 1, 9),
    (v_exam_id, '3 pizzas are shared equally by 4 friends. How much pizza does each friend get?', 'multiple_choice', '["3/4","4/3","1/3","3/1"]'::jsonb, '3/4', 4, 1, 10),
    (v_exam_id, 'What is (8 + 4) x 2 - 6?', 'multiple_choice', '["18","20","24","14"]'::jsonb, '18', 4, 1, 11),
    (v_exam_id, 'What is 15 - 3 x 4 + 2?', 'multiple_choice', '["5","50","14","9"]'::jsonb, '5', 4, 1, 12),
    (v_exam_id, 'Add 8 and 7, then multiply the sum by 3. What is the result?', 'multiple_choice', '["45","29","38","21"]'::jsonb, '45', 4, 1, 13),
    (v_exam_id, 'How many centimeters are in 4.5 meters?', 'multiple_choice', '["450","45","4500","400"]'::jsonb, '450', 4, 1, 14),
    (v_exam_id, 'A recipe needs 3 pounds of flour. How many ounces is that? (1 lb = 16 oz)', 'multiple_choice', '["48","32","36","45"]'::jsonb, '48', 4, 1, 15),
    (v_exam_id, 'What is the volume of a box with length 5 cm, width 3 cm, and height 4 cm?', 'multiple_choice', '["60 cm3","12 cm3","32 cm3","20 cm3"]'::jsonb, '60 cm3', 4, 1, 16),
    (v_exam_id, 'A fish tank is 20 in long, 10 in wide, and 12 in tall. What is its volume?', 'multiple_choice', '["2400 in3","240 in3","1200 in3","2000 in3"]'::jsonb, '2400 in3', 4, 1, 17),
    (v_exam_id, 'Which ordered pair is 3 units right and 5 units up from the origin?', 'multiple_choice', '["(3,5)","(5,3)","(-3,5)","(3,-5)"]'::jsonb, '(3,5)', 4, 1, 18),
    (v_exam_id, 'A park is located at point (2,7) on a map grid. If you move 4 units left, what is the new location?', 'multiple_choice', '["(-2,7)","(2,3)","(6,7)","(2,11)"]'::jsonb, '(-2,7)', 4, 1, 19),
    (v_exam_id, 'Which quadrilateral always has 4 right angles?', 'multiple_choice', '["Rectangle","Rhombus","Trapezoid","Parallelogram"]'::jsonb, 'Rectangle', 4, 1, 20),
    (v_exam_id, 'What is 6.72 x 100?', 'multiple_choice', '["672","67.2","6720","0.672"]'::jsonb, '672', 4, 1, 21),
    (v_exam_id, 'What is 850 divided by 10?', 'multiple_choice', '["85","8.5","850","8500"]'::jsonb, '85', 4, 1, 22),
    (v_exam_id, 'A gym membership costs $25 to join plus $15 per month. How much is the total cost for 3 months, including the joining fee?', 'multiple_choice', '["$70","$45","$65","$55"]'::jsonb, '$70', 4, 1, 23),
    (v_exam_id, 'Four students measured their pencils: 5 1/2 in, 6 in, 5 1/2 in, and 7 in. What is the total length of all four pencils?', 'multiple_choice', '["24 in","23 in","24.5 in","22 in"]'::jsonb, '24 in', 4, 1, 24),
    (v_exam_id, 'A recipe calls for 2/3 cup of sugar per batch. How much sugar is needed for 3 batches?', 'multiple_choice', '["2 cups","1 1/3 cups","3 cups","2/9 cup"]'::jsonb, '2 cups', 4, 1, 25);

  raise notice 'Created exam % under class %', v_exam_id, v_class_id;
end $$;
