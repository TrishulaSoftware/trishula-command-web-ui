import { describe, expect, it } from "vitest";
import {
  addTaskToWorkstream,
  computeWbsSummary,
  isValidCommandWebState,
  loadLocalState,
  parseCommandWebStateJson,
  saveLocalState,
  STORAGE_KEY,
  updateTaskStatus,
} from "../lib/stateStore";
import type { CommandWebState } from "../lib/types";

const sampleState: CommandWebState = {
  schemaVersion: "1.0.0",
  projectTitle: "Test Command Web",
  architect: "Cliff Finneyfrock",
  lastUpdated: "2026-12-20T00:00:00.000Z",
  workstreams: [
    {
      id: "ws-1",
      name: "Workstream 1",
      description: "Core tasks",
      tasks: [
        {
          id: "t-1",
          code: "WBS.1",
          title: "Task One",
          owner: "Cliff Finneyfrock",
          status: "done",
          priority: "high",
          progress: 100,
        },
        {
          id: "t-2",
          code: "WBS.2",
          title: "Task Two",
          owner: "Cliff Finneyfrock",
          status: "pending",
          priority: "medium",
          progress: 0,
        },
      ],
    },
  ],
  telemetry: [
    {
      id: "m-1",
      label: "Latency",
      value: 10,
      unit: "ms",
      status: "healthy",
      updatedAt: "2026-12-20T00:00:00.000Z",
    },
  ],
};

describe("stateStore", () => {
  it("validates CommandWebState objects", () => {
    expect(isValidCommandWebState(sampleState)).toBe(true);
    expect(isValidCommandWebState(null)).toBe(false);
    expect(isValidCommandWebState({ projectTitle: "incomplete" })).toBe(false);
  });

  it("computes WBS summary metrics", () => {
    const summary = computeWbsSummary(sampleState.workstreams);
    expect(summary).toEqual({
      totalTasks: 2,
      doneTasks: 1,
      inProgressTasks: 0,
      blockedTasks: 0,
      pendingTasks: 1,
      overallProgress: 50,
    });
  });

  it("updates task status and adjusts progress", () => {
    const updated = updateTaskStatus(sampleState, "ws-1", "t-2", "done");
    const task = updated.workstreams[0].tasks.find((t) => t.id === "t-2");
    expect(task?.status).toBe("done");
    expect(task?.progress).toBe(100);
  });

  it("adds a new task to a workstream", () => {
    const updated = addTaskToWorkstream(sampleState, "ws-1", "Verify GitHub Pages export");
    expect(updated.workstreams[0].tasks).toHaveLength(3);
    expect(updated.workstreams[0].tasks[2].title).toBe("Verify GitHub Pages export");
  });

  it("persists and reloads state via storage interface", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };
    expect(saveLocalState(storage, sampleState)).toBe(true);
    expect(map.has(STORAGE_KEY)).toBe(true);
    expect(loadLocalState(storage)).toEqual(sampleState);
  });

  it("parses valid JSON and rejects invalid JSON", () => {
    expect(parseCommandWebStateJson(JSON.stringify(sampleState))).toEqual(sampleState);
    expect(parseCommandWebStateJson("{not-json")).toBeNull();
    expect(parseCommandWebStateJson(JSON.stringify({ hello: "world" }))).toBeNull();
  });
});
