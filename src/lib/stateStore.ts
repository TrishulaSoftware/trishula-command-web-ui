import type { CommandWebState, TaskStatus, WbsSummary, WbsWorkstream } from "./types";

export const STORAGE_KEY = "trishula_command_web_state_v1";

export function isValidCommandWebState(value: unknown): value is CommandWebState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CommandWebState>;
  return (
    typeof candidate.schemaVersion === "string" &&
    typeof candidate.projectTitle === "string" &&
    typeof candidate.architect === "string" &&
    typeof candidate.lastUpdated === "string" &&
    Array.isArray(candidate.workstreams) &&
    Array.isArray(candidate.telemetry)
  );
}

export function computeWbsSummary(workstreams: WbsWorkstream[]): WbsSummary {
  let totalTasks = 0;
  let doneTasks = 0;
  let inProgressTasks = 0;
  let blockedTasks = 0;
  let pendingTasks = 0;
  let progressSum = 0;

  for (const ws of workstreams) {
    for (const task of ws.tasks) {
      totalTasks += 1;
      progressSum += Math.max(0, Math.min(100, Number.isFinite(task.progress) ? task.progress : 0));
      switch (task.status) {
        case "done":
          doneTasks += 1;
          break;
        case "in_progress":
          inProgressTasks += 1;
          break;
        case "blocked":
          blockedTasks += 1;
          break;
        default:
          pendingTasks += 1;
          break;
      }
    }
  }

  return {
    totalTasks,
    doneTasks,
    inProgressTasks,
    blockedTasks,
    pendingTasks,
    overallProgress: totalTasks === 0 ? 0 : Math.round(progressSum / totalTasks),
  };
}

export function updateTaskStatus(
  state: CommandWebState,
  workstreamId: string,
  taskId: string,
  status: TaskStatus
): CommandWebState {
  const progressForStatus = (s: TaskStatus, current: number): number => {
    if (s === "done") return 100;
    if (s === "pending") return 0;
    if (s === "in_progress" && (current === 0 || current === 100)) return 50;
    return current;
  };

  return {
    ...state,
    lastUpdated: new Date().toISOString(),
    workstreams: state.workstreams.map((ws) => {
      if (ws.id !== workstreamId) return ws;
      return {
        ...ws,
        tasks: ws.tasks.map((task) => {
          if (task.id !== taskId) return task;
          return {
            ...task,
            status,
            progress: progressForStatus(status, task.progress),
          };
        }),
      };
    }),
  };
}

export function addTaskToWorkstream(
  state: CommandWebState,
  workstreamId: string,
  title: string,
  owner = "Cliff Finneyfrock"
): CommandWebState {
  const trimmed = title.trim();
  if (!trimmed) return state;

  return {
    ...state,
    lastUpdated: new Date().toISOString(),
    workstreams: state.workstreams.map((ws) => {
      if (ws.id !== workstreamId) return ws;
      const nextIndex = ws.tasks.length + 1;
      const wsPrefix = ws.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "WBS";
      return {
        ...ws,
        tasks: [
          ...ws.tasks,
          {
            id: `${ws.id}-t${Date.now()}`,
            code: `${wsPrefix}.${nextIndex}`,
            title: trimmed,
            owner,
            status: "pending",
            priority: "medium",
            progress: 0,
          },
        ],
      };
    }),
  };
}

export function loadLocalState(storage: Pick<Storage, "getItem"> | null): CommandWebState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidCommandWebState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLocalState(
  storage: Pick<Storage, "setItem"> | null,
  state: CommandWebState
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function parseCommandWebStateJson(jsonText: string): CommandWebState | null {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return isValidCommandWebState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
