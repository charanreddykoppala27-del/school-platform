export type RosterStudent = {
  id: string;
  full_name: string | null;
  email: string | null;
};

export type Submission = {
  id: string;
  student_id: string;
  content: string | null;
  file_url: string | null;
  submitted_at: string | null;
  score: number | null;
  feedback: string | null;
};

export type Assignment = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  max_points: number;
  unit_id: string | null;
  assignment_submissions: Submission[];
};

export type UnitOption = {
  id: string;
  title: string;
};

export const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "tardy",
  "excused",
] as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export type Announcement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
};

export type ExamQuestion = {
  id: string;
  question_text: string;
  question_type: string;
  options: string[] | null;
  correct_answer: string | null;
  points: number;
  negative_points: number;
  order_index: number;
};

export type ExamAnswer = {
  id: string;
  question_id: string;
  answer_text: string | null;
  is_correct: boolean | null;
  points_awarded: number | null;
};

export type ExamAttempt = {
  id: string;
  student_id: string;
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  feedback: string | null;
  graded_at: string | null;
  exam_answers: ExamAnswer[];
};

export type Exam = {
  id: string;
  title: string;
  exam_date: string | null;
  max_points: number;
  unit_id: string | null;
  time_limit_minutes: number | null;
  opens_at: string | null;
  closes_at: string | null;
  exam_questions: ExamQuestion[];
  exam_attempts: ExamAttempt[];
};
