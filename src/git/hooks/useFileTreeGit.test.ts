import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { gitApi } from "../api";
import { useFileTreeGit as readTree } from "./useFileTreeGit";
import type { FileChange, GitContext, RepositoryRefresh, RepositorySummary } from "../models";
import { useGitRepositories } from "./useGitRepositories";
import type { Project } from "../../lib/types";

vi.mock("../api", () => ({
  gitApi: { context: vi.fn(), refreshRepository: vi.fn(), onRepositoryChange: vi.fn() },
}));
const change = (path: string, kind: FileChange["kind"]): FileChange => ({
  path,
  kind,
  staged: false,
  unstaged: true,
  conflict: false,
  ignored: false,
  originalPath: null,
  indexStatus: null,
  worktreeStatus: "M",
  additions: 1,
  deletions: 0,
});
const context = (id: number, prefix = ""): GitContext => ({
  git: { path: "git", version: "2.40", supported: true, error: null },
  repository: { id, path: "/repo", name: "Repo", group: null, favorite: false, order: 0 },
  projectPrefix: prefix,
  error: null,
});
const refresh = (id: number, files: FileChange[]): RepositoryRefresh => ({
  summary: { ...context(id).repository, kind: "workTree" } as RepositorySummary,
  snapshot: { id, repositoryId: id, headOid: null, files },
});
function useFileTreeGit(projects: Project[]) {
  return readTree(useGitRepositories(projects, true, null), projects);
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(gitApi.onRepositoryChange).mockResolvedValue(() => {});
});

it("loads all projects, sharing one status for projects in the same worktree", async () => {
  vi.mocked(gitApi.context).mockImplementation(async (id) =>
    id === "p3" ? context(2) : context(1, id === "p1" ? "" : "src"),
  );
  vi.mocked(gitApi.refreshRepository).mockImplementation(async (id) =>
    refresh(id, [change("src/new.ts", "untracked")]),
  );
  const projects = [
    { id: "p1", name: "Root", root: "/repo" },
    { id: "p2", name: "Sub", root: "/repo/src" },
    { id: "p3", name: "Closed", root: "/other" },
  ];
  const { result } = renderHook(() => useFileTreeGit(projects));
  await waitFor(() => expect(result.current.get("p2")?.get("new.ts")?.kind).toBe("untracked"));
  expect(result.current.get("p1")?.get("src/new.ts")?.kind).toBe("untracked");
  await waitFor(() => expect(result.current.get("p3")?.get("src/new.ts")?.kind).toBe("untracked"));
  expect(gitApi.refreshRepository).toHaveBeenCalledTimes(2);
  expect(gitApi.context).toHaveBeenCalledWith("p3");
});

it("ignores a late snapshot after the same project points at a different root", async () => {
  let resolveOld!: (snapshot: RepositoryRefresh) => void;
  vi.mocked(gitApi.context).mockResolvedValueOnce(context(1)).mockResolvedValueOnce(context(2));
  vi.mocked(gitApi.refreshRepository)
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolveOld = resolve;
      }),
    )
    .mockResolvedValueOnce(refresh(2, [change("fresh.ts", "added")]));
  const { result, rerender } = renderHook(
    ({ root }) => useFileTreeGit([{ id: "p1", name: "Repo", root }]),
    { initialProps: { root: "/old" } },
  );
  await waitFor(() => expect(gitApi.refreshRepository).toHaveBeenCalledWith(1));
  rerender({ root: "/new" });
  await waitFor(() => expect(result.current.get("p1")?.get("fresh.ts")?.kind).toBe("added"));
  await act(async () => {
    resolveOld(refresh(1, [change("old.ts", "modified")]));
  });
  expect(result.current.get("p1")?.get("fresh.ts")?.kind).toBe("added");
  expect(result.current.get("p1")?.has("old.ts")).toBe(false);
});

it("clears previous decorations when Git status fails", async () => {
  vi.mocked(gitApi.context).mockResolvedValue(context(1));
  vi.mocked(gitApi.refreshRepository).mockResolvedValue(refresh(1, [change("a.ts", "modified")]));
  const projects = [{ id: "p1", name: "Repo", root: "/repo" }];
  const { result } = renderHook(() => useFileTreeGit(projects));
  await waitFor(() => expect(result.current.get("p1")?.has("a.ts")).toBe(true));
  vi.mocked(gitApi.refreshRepository).mockRejectedValueOnce(new Error("repository removed"));
  act(() => vi.mocked(gitApi.onRepositoryChange).mock.calls[0]![0](1));
  await waitFor(() => expect(result.current.get("p1")).toBeUndefined());
});

it("keeps other projects' decorations while a newly imported project is loading", async () => {
  const projects = [
    { id: "p1", name: "First", root: "/first" },
    { id: "p2", name: "Second", root: "/second" },
  ];
  vi.mocked(gitApi.context).mockImplementation(async (id) => context(id === "p1" ? 1 : 2));
  vi.mocked(gitApi.refreshRepository).mockImplementation(async (id) =>
    refresh(id, [change("changed.ts", "modified")]),
  );
  const { result, rerender } = renderHook(({ items }) => useFileTreeGit(items), {
    initialProps: { items: [projects[0]!] },
  });
  await waitFor(() => expect(result.current.get("p1")?.has("changed.ts")).toBe(true));
  vi.mocked(gitApi.context).mockImplementation(() => new Promise(() => {}));
  rerender({ items: projects });
  expect(result.current.get("p1")?.has("changed.ts")).toBe(true);
});
