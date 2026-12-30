"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Plus,
  RefreshCw,
  Search,
  Upload,
} from "lucide-react";
import {
  addTaskToWorkstream,
  computeWbsSummary,
  loadLocalState,
  parseCommandWebStateJson,
  saveLocalState,
  STORAGE_KEY,
  updateTaskStatus,
} from "@/lib/stateStore";
import type { CommandWebState, TaskStatus } from "@/lib/types";

interface CommandDashboardProps {
  fallbackState: CommandWebState;
}

const STATUS_BADGES: Record<TaskStatus, { label: string; className: string }> = {
  done: {
    label: "Done",
    className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  in_progress: {
    label: "In Progress",
    className: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  },
  blocked: {
    label: "Blocked",
    className: "border-red-500/40 bg-red-500/15 text-red-300",
  },
  pending: {
    label: "Pending",
    className: "border-slate-500/40 bg-slate-500/15 text-slate-300",
  },
};

const TELEMETRY_COLORS = {
  healthy: "border-emerald-500/30 bg-emerald-500/5 text-emerald-300",
  warning: "border-amber-500/30 bg-amber-500/5 text-amber-300",
  critical: "border-red-500/30 bg-red-500/5 text-red-300",
};

export default function CommandDashboard({ fallbackState }: CommandDashboardProps) {
  const [state, setState] = useState<CommandWebState>(fallbackState);
  const [hydrated, setHydrated] = useState(false);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [newTaskTitles, setNewTaskTitles] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const local = loadLocalState(window.localStorage);
    if (local) {
      setState(local);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveLocalState(window.localStorage, state);
  }, [state, hydrated]);

  const summary = useMemo(() => computeWbsSummary(state.workstreams), [state.workstreams]);

  const flashNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const handleReloadRemote = async () => {
    try {
      const response = await fetch("./command_web_state.json", { cache: "no-store" });
      if (!response.ok) {
        flashNotice("Could not reload command_web_state.json.");
        return;
      }
      const parsed = parseCommandWebStateJson(await response.text());
      if (!parsed) {
        flashNotice("Invalid command_web_state.json schema.");
        return;
      }
      setState(parsed);
      flashNotice("Reloaded from command_web_state.json.");
    } catch {
      flashNotice("Reload failed (offline or missing JSON).");
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "command_web_state.json";
    link.click();
    URL.revokeObjectURL(url);
    flashNotice("Exported command_web_state.json.");
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCommandWebStateJson(text);
    if (!parsed) {
      flashNotice("Import rejected: invalid CommandWebState JSON.");
      return;
    }
    setState(parsed);
    flashNotice(`Imported ${file.name}.`);
    event.target.value = "";
  };

  const handleStatusChange = (workstreamId: string, taskId: string, nextStatus: TaskStatus) => {
    setState((prev) => updateTaskStatus(prev, workstreamId, taskId, nextStatus));
  };

  const handleAddTask = (workstreamId: string) => {
    const title = (newTaskTitles[workstreamId] ?? "").trim();
    if (!title) return;
    setState((prev) => addTaskToWorkstream(prev, workstreamId, title, prev.architect));
    setNewTaskTitles((prev) => ({ ...prev, [workstreamId]: "" }));
  };

  const handleResetLocal = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setState(fallbackState);
    flashNotice("Reset localStorage to bundled state.");
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
            <Activity className="h-3.5 w-3.5" />
            <span>Static Bundle • GitHub Pages Ready</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {state.projectTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Architect: <span className="font-medium text-slate-200">{state.architect}</span>
            {" • "}Schema <code className="font-mono text-xs text-sky-300">v{state.schemaVersion}</code>
            {" • "}Updated{" "}
            <span className="font-mono text-xs text-slate-300">
              {new Date(state.lastUpdated).toLocaleString()}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReloadRemote}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-medium text-sky-200 transition hover:bg-sky-500/25"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleResetLocal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-red-500/40 hover:text-red-300"
          >
            Reset
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className="mb-6 rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-sm text-sky-200"
        >
          {notice}
        </div>
      )}

      {/* KPI Summary */}
      <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="col-span-2 rounded-xl border border-border bg-panel p-4 lg:col-span-1">
          <p className="text-xs uppercase tracking-wider text-slate-400">Overall Progress</p>
          <p className="mt-1 font-mono text-2xl font-bold text-white">{summary.overallProgress}%</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-sky-400 transition-all"
              style={{ width: `${summary.overallProgress}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-panel p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total Tasks</p>
          <p className="mt-1 font-mono text-2xl font-bold text-white">{summary.totalTasks}</p>
        </div>
        <div className="rounded-xl border border-border bg-panel p-4">
          <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Done
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-300">{summary.doneTasks}</p>
        </div>
        <div className="rounded-xl border border-border bg-panel p-4">
          <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-sky-400">
            <Clock className="h-3.5 w-3.5" />
            In Progress
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-sky-300">{summary.inProgressTasks}</p>
        </div>
        <div className="rounded-xl border border-border bg-panel p-4">
          <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-red-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            Blocked
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-red-300">{summary.blockedTasks}</p>
        </div>
      </section>

      {/* Telemetry Strip */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Live Telemetry Snapshot
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {state.telemetry.map((metric) => (
            <div
              key={metric.id}
              className={`rounded-xl border p-4 ${TELEMETRY_COLORS[metric.status]}`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-300">{metric.label}</p>
                <span className="rounded-full border border-current/30 px-2 py-0.5 text-[10px] font-semibold uppercase">
                  {metric.status}
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-white">
                {metric.value}
                <span className="ml-1 text-sm font-normal text-slate-400">{metric.unit}</span>
              </p>
              {metric.delta !== undefined && (
                <p className="mt-1 font-mono text-xs text-slate-400">
                  Delta: {metric.delta > 0 ? `+${metric.delta}` : metric.delta} {metric.unit}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Filters */}
      <section className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter WBS tasks by code, title, or owner..."
            className="w-full rounded-lg border border-border bg-panel py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "pending", "in_progress", "done", "blocked"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === filter
                  ? "border-sky-500/60 bg-sky-500/20 text-sky-200"
                  : "border-border bg-panel text-slate-400 hover:text-slate-200"
              }`}
            >
              {filter === "all" ? "All" : STATUS_BADGES[filter].label}
            </button>
          ))}
        </div>
      </section>

      {/* Workstreams */}
      <section className="space-y-6">
        {state.workstreams.map((ws) => {
          const visibleTasks = ws.tasks.filter((task) => {
            if (statusFilter !== "all" && task.status !== statusFilter) return false;
            if (!normalizedQuery) return true;
            return (
              task.title.toLowerCase().includes(normalizedQuery) ||
              task.code.toLowerCase().includes(normalizedQuery) ||
              task.owner.toLowerCase().includes(normalizedQuery)
            );
          });

          return (
            <div key={ws.id} className="rounded-xl border border-border bg-panel">
              <div className="border-b border-border px-5 py-4">
                <h3 className="text-base font-semibold text-white">{ws.name}</h3>
                <p className="mt-0.5 text-xs text-slate-400">{ws.description}</p>
              </div>

              <div className="divide-y divide-border/70">
                {visibleTasks.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-slate-500">
                    No tasks match the current filter.
                  </p>
                ) : (
                  visibleTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-sky-400">{task.code}</span>
                          <span className="text-sm font-medium text-slate-100">{task.title}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Owner: {task.owner} • Priority: {task.priority} • {task.progress}%
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Status for ${task.code}`}
                          value={task.status}
                          onChange={(e) =>
                            handleStatusChange(ws.id, task.id, e.target.value as TaskStatus)
                          }
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium focus:outline-none ${STATUS_BADGES[task.status].className}`}
                        >
                          <option value="pending" className="bg-panel text-slate-200">
                            Pending
                          </option>
                          <option value="in_progress" className="bg-panel text-slate-200">
                            In Progress
                          </option>
                          <option value="done" className="bg-panel text-slate-200">
                            Done
                          </option>
                          <option value="blocked" className="bg-panel text-slate-200">
                            Blocked
                          </option>
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add task row */}
              <div className="flex gap-2 border-t border-border bg-surface/40 px-5 py-3">
                <input
                  type="text"
                  value={newTaskTitles[ws.id] ?? ""}
                  onChange={(e) =>
                    setNewTaskTitles((prev) => ({ ...prev, [ws.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddTask(ws.id);
                  }}
                  placeholder="Add a task to this workstream..."
                  className="flex-1 rounded-lg border border-border bg-obsidian px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddTask(ws.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 transition hover:bg-sky-500/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}
