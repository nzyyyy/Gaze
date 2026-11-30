import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { gitApi, type RepositorySummary } from "../api";
import { useGitRepositories } from "./useGitRepositories";
import { useProjectBranch } from "./useProjectBranch";
import type { Project } from "../../lib/types";

vi.mock("../api", () => ({
  gitApi: { context: vi.fn(), refreshRepository: vi.fn(), onRepositoryChange: vi.fn() },
}));
const a = { id: "a", name: "A", root: "/a" };
const b = { id: "b", name: "B", root: "/b" };
const projects = [a, b];
const summary = (id: number, branch: string | null) =>
  ({
    id,
    kind: "bare",
    branch,
    headOid: "abcdef123456",
  }) as RepositorySummary;
function useBranch(project: Project | null, all = true) {
  return useProjectBranch(useGitRepositories(projects, all, project), project);
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(gitApi.onRepositoryChange).mockResolvedValue(() => {});
  vi.mocked(gitApi.context).mockImplementation(async (projectId) => ({
    repository: summary(projectId === a.id ? 1 : 2, "main"),
    projectPrefix: "",
    error: null,
    git: { path: "git", version: "2.40", supported: true, error: null },
  }));
  vi.mocked(gitApi.refreshRepository).mockImplementation(async (id) => ({
    summary: summary(id, id === 1 ? "main" : "dev"),
    snapshot: null,
  }));
});

it("switches between warmed branches without context or status requests, including on focus", async () => {
  const { result, rerender } = renderHook(({ project }) => useBranch(project), {
    initialProps: { project: a },
  });
  await waitFor(() => expect(gitApi.refreshRepository).toHaveBeenCalledTimes(2));
  rerender({ project: b });
  expect(result.current).toBe("dev");
  rerender({ project: a });
  expect(result.current).toBe("main");
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
  });
  expect(gitApi.context).toHaveBeenCalledTimes(2);
  expect(gitApi.refreshRepository).toHaveBeenCalledTimes(2);
});

it("updates the branch on its repository event and clears it on failure", async () => {
  const { result } = renderHook(() => useBranch(a, false));
  await waitFor(() => expect(result.current).toBe("main"));
  const change = vi.mocked(gitApi.onRepositoryChange).mock.calls[0]![0];
  vi.mocked(gitApi.refreshRepository).mockResolvedValueOnce({
    summary: summary(1, null),
    snapshot: null,
  });
  await act(async () => change(1));
  expect(result.current).toBe("分离 HEAD · abcdef12");
  vi.mocked(gitApi.refreshRepository).mockRejectedValueOnce(new Error("repository unavailable"));
  await act(async () => change(1));
  expect(result.current).toBeNull();
  expect(gitApi.context).toHaveBeenCalledTimes(1);
});

it("does not request Git context with no consumers", () => {
  const { result } = renderHook(() => useBranch(null, false));
  expect(result.current).toBeNull();
  expect(gitApi.context).not.toHaveBeenCalled();
});
