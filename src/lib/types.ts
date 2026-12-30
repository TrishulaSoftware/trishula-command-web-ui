export type TaskStatus = "pending" | "in_progress" | "done" | "blocked";

export type PriorityLevel = "low" | "medium" | "high" | "critical";

export interface WbsTask {
  id: string;
  code: string;
  title: string;
  owner: string;
  status: TaskStatus;
  priority: PriorityLevel;
  progress: number; // 0-100
  dueDate?: string;
  notes?: string;
}

export interface WbsWorkstream {
  id: string;
  name: string;
  description: string;
  tasks: WbsTask[];
}

export interface TelemetryMetric {
  id: string;
  label: string;
  value: number;
  unit: string;
  delta?: number;
  status: "healthy" | "warning" | "critical";
  updatedAt: string;
}

export interface CommandWebState {
  schemaVersion: string;
  projectTitle: string;
  architect: string;
  lastUpdated: string;
  workstreams: WbsWorkstream[];
  telemetry: TelemetryMetric[];
}

export interface WbsSummary {
  totalTasks: number;
  doneTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  pendingTasks: number;
  overallProgress: number; // 0-100 rounded integer
}
