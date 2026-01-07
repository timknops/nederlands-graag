export type ApiOption = {
  id: number;
  text: string;
  order?: number;
};

export type ApiQuestion = {
  id: number;
  text: string;
  kind?: string;
  target_level?: string;
  order?: number;
  is_active?: boolean;
  options: ApiOption[];
};