export type ExamStatus =
  "Draft" | "Review" | "Returned" | "Approved" | "Locked";
export interface BlueprintRow {
  section: string;
  chapter: string;
  topic?: string;
  level: string;
  type: string;
  bloom: string;
  count: number;
  take: number;
  marks: number;
  or: boolean;
  instructions: string;
}
export interface ExamConfiguration {
  institution: string;
  year: string;
  subject: string;
  grade: string;
  title: string;
  code: string;
  date: string;
  duration: number;
  language: string;
  total: number;
  copies: number;
  overlap: number;
  tolerance: number;
  instructions: string;
  font: string;
  size: number;
  numbering: "Continuous" | "Per section";
  paper: "A4" | "Letter";
  seed: number;
  grounded: boolean;
}
export interface QuestionSnapshot {
  id: string;
  version: number;
  chapter: string;
  topic?: string;
  level: string;
  type: string;
  marks: number;
  language: string;
  text: string;
  options: string[];
  answer: string;
  solution?: string;
  minutes?: number;
  locked?: boolean;
  rubric?: Array<{ points: number; label: string }>;
}
export interface Exam {
  id: string;
  author: string;
  course: string;
  status: ExamStatus;
  version: number;
  digest?: string;
  config: ExamConfiguration;
  rows: BlueprintRow[];
  sets: QuestionSnapshot[][];
  events: Array<{
    at: string;
    actor: string;
    action: string;
    note: string;
    version: number;
  }>;
  release?: {
    recipient: string;
    from: number;
    to: number;
    index: number;
    version: number;
  };
}
export interface Handoff {
  schema: "academic-studio.exam.v1";
  id: string;
  course: string;
  code: string;
  subject: string;
  date: string;
  total: number;
  version: number;
  digest: string;
  sets: Array<{ code: string; questionIds: string[] }>;
  comparison: Array<{
    pair: string;
    common: number;
    percent: number;
    delta: number;
  }>;
}
