export type Standard = {
  id: string;
  code: string;
  description: string;
};

export type LessonResource = {
  id: string;
  label: string;
  url: string;
  order_index: number;
};

export type Lesson = {
  id: string;
  title: string;
  description: string | null;
  objectives: string | null;
  lesson_date: string | null;
  order_index: number;
  lesson_resources: LessonResource[];
};

export type Unit = {
  id: string;
  title: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  order_index: number;
  unit_standards: { standards: Standard | null }[];
  lessons: Lesson[];
};
