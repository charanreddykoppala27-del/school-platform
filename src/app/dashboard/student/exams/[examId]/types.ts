export type ExamMeta = {
  id: string;
  title: string;
  max_points: number;
  time_limit_minutes: number | null;
  opens_at: string | null;
  closes_at: string | null;
  class_id: string;
};

export type Attempt = {
  id: string;
  exam_id: string;
  student_id: string;
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  feedback: string | null;
  graded_at: string | null;
};

export type AttemptQuestion = {
  question_id: string;
  question_text: string;
  question_type: "multiple_choice" | "true_false" | "short_answer" | "essay";
  options: string[] | null;
  points: number;
  order_index: number;
  my_answer: string | null;
};
