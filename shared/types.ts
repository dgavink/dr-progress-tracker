export const STATUSES = ['todo', 'inprogress', 'hold', 'done'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  todo: 'To do',
  inprogress: 'In progress',
  hold: 'Hold',
  done: 'Done',
};

export const OBJECTIVES = [
  'Setup',
  'Ethics',
  'Obj 1 Grading',
  'Obj 2 Quality check',
  'Obj 3 Edge',
  'Obj 4 Explainability',
  'Obj 5 Knowledge graph',
  'Writing',
  'Presentation',
] as const;
export type Objective = (typeof OBJECTIVES)[number];

export type Role = 'student' | 'supervisor';

export interface Task {
  id: string;
  title: string;
  objective: Objective;
  status: Status;
  due: string; // yyyy-mm-dd or ''
  estHours: number;
  spentHours: number;
  notes: string;
  updatedAt: string; // ISO
  doneAt?: string; // ISO, set when status becomes done
}

export interface LogEntry {
  id: string;
  date: string; // yyyy-mm-dd
  text: string;
  hours: number;
  taskId?: string;
}

export interface Comment {
  id: string;
  targetType: 'task' | 'log';
  targetId: string;
  author: Role;
  text: string;
  createdAt: string;
  readByStudent: boolean;
}

export interface Settings {
  projectStart: string;
  interimDate: string;
  targetPercent: number;
}

export interface TrackerData {
  tasks: Task[];
  logs: LogEntry[];
  comments: Comment[];
  settings: Settings;
}
