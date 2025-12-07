export interface Lesson {
  id: number;
  title: string;
  description: string;
  language_level: string;
  progress: number;
  completed: boolean;
}

export interface Theme {
  id: number;
  title: string;
  description: string;
  progress: number;
  completed: boolean;
  lessons: Lesson[];
}

export interface CurriculumResponse {
  items: Theme[];
  count: number;
}
