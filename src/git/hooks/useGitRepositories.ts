import { useEffect, useState, useSyncExternalStore } from "react";
import { t } from "../../lib/i18n";
import type { Project } from "../../lib/types";
import { gitApi, type RepositorySummary, type WorkingTreeSnapshot } from "../api";
import { errorMessage } from "../types";

interface ProjectContext {
  repositoryId?: number;
  prefix: string;
  error?: string;
}

interface ProjectEntry {
  root: string;
  context?: ProjectContext;
  request?: Promise<void>;
}

interface RepositoryState {
  summary?: RepositorySummary;
  snapshot?: WorkingTreeSnapshot;
  stale: boolean;
  error?: string;
}

interface RepositoryEntry {
  state: RepositoryState;
  version: number;
  attempted?: number;
  request?: Promise<WorkingTreeSnapshot | undefined>;
}

export class GitRepositories {
  private projects = new Map<string, ProjectEntry>();
  private repositories = new Map<number, RepositoryEntry>();
  private demanded = new Set<string>();
  private listeners = new Set<() => void>();
  private revision = 0;
  private ready?: Promise<unknown>;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getRevision = () => this.revision;

  private publish() {
    this.revision++;
    for (const listener of this.listeners) listener();
  }

  getProject(project: Project | null) {
    if (!project) return;
    const entry = this.projects.get(project.id);
    if (entry?.root === project.root) return entry.context;
  }

  getRepository(id?: number) {
    return id == null ? undefined : this.repositories.get(id)?.state;
  }

  connect() {
    let disposed = false;
    const subscription = gitApi.onRepositoryChange((id) => {
      if (disposed || !this.invalidate(id)) return;
      for (const projectId of this.demanded) {
        if (this.projects.get(projectId)?.context?.repositoryId === id) {
          void this.ensureRepository(id);
          break;
        }
      }
    });
    this.ready = subscription.catch(() => undefined);
    return () => {
      disposed = true;
      void subscription.then((stop) => stop()).catch(() => {});
    };
  }

  setProjects(projects: Project[], showAll: boolean, primary: Project | null) {
    const roots = new Map(projects.map(({ id, root }) => [id, root]));
    this.demanded = new Set(showAll ? roots.keys() : primary ? [primary.id] : []);
    let removed = false;
    for (const [id, entry] of this.projects) {
      if (roots.get(id) === entry.root) continue;
      this.projects.delete(id);
      removed = true;
    }
    if (removed) {
      this.pruneRepositories();
      this.publish();
    }
    for (const project of projects) {
      if (this.demanded.has(project.id)) void this.ensureProject(project);
    }
  }

  private pruneRepositories() {
    const attached = new Set(
      [...this.projects.values()].map(({ context }) => context?.repositoryId),
    );
    for (const id of this.repositories.keys()) {
      if (!attached.has(id)) this.repositories.delete(id);
    }
  }

  redetect(project: Project) {
    this.projects.delete(project.id);
    this.pruneRepositories();
    this.publish();
    return this.ensureProject(project, true);
  }

  private async ensureProject(project: Project, redetect = false) {
    let entry = this.projects.get(project.id);
    if (!entry) {
      entry = { root: project.root };
      this.projects.set(project.id, entry);
    }
    const target = entry;
    if (!target.context && !target.request) {
      target.request = (async () => {
        try {
          const { repository, projectPrefix, error } = await gitApi.context(project.id);
          if (this.projects.get(project.id) !== target) return;
          target.context = {
            repositoryId: repository?.id,
            prefix: projectPrefix,
            error: error ?? (repository ? undefined : t("未初始化 Git")),
          };
          if (repository && !this.repositories.has(repository.id)) {
            this.repositories.set(repository.id, {
              state: { stale: true },
              version: 0,
            });
          }
        } catch (cause) {
          if (this.projects.get(project.id) !== target) return;
          target.context = { prefix: "", error: errorMessage(cause) };
        }
        target.request = undefined;
        this.publish();
      })();
    }
    await target.request;
    const id = target.context?.repositoryId;
    if (id == null || this.projects.get(project.id) !== target) return;
    if (redetect) await this.refreshRepository(id);
    else if (this.demanded.has(project.id)) await this.ensureRepository(id);
  }

  private invalidate(id: number) {
    const entry = this.repositories.get(id);
    if (!entry) return false;
    entry.version++;
    if (!entry.state.stale || entry.state.error) {
      entry.state = { ...entry.state, stale: true, error: undefined };
      this.publish();
    }
    return true;
  }

  refreshRepository(id: number) {
    this.invalidate(id);
    return this.ensureRepository(id);
  }

  ensureRepository = (id?: number) => {
    const entry = id == null ? undefined : this.repositories.get(id);
    if (id == null || !entry) return Promise.resolve(undefined);
    if (entry.request) return entry.request;
    if (!entry.state.stale) return Promise.resolve(entry.state.snapshot);
    if (entry.attempted === entry.version) return Promise.resolve(undefined);
    entry.request = this.readRepository(id, entry);
    return entry.request;
  };

  private async readRepository(id: number, entry: RepositoryEntry) {
    await this.ready;
    while (this.repositories.get(id) === entry && entry.attempted !== entry.version) {
      const version = entry.version;
      entry.attempted = version;
      let state: RepositoryState;
      try {
        const { summary, snapshot } = await gitApi.refreshRepository(id);
        const error =
          summary.error ??
          (summary.kind === "workTree" && !snapshot ? t("无法读取变更") : undefined);
        state = { summary, snapshot: snapshot ?? undefined, stale: !!error, error };
      } catch (cause) {
        state = { ...entry.state, stale: true, error: errorMessage(cause) };
      }
      if (this.repositories.get(id) !== entry) return;
      if (entry.version !== version) continue;
      entry.state = state;
      entry.request = undefined;
      this.publish();
      return state.stale ? undefined : state.snapshot;
    }
  }
}

export function useGitRepositories(projects: Project[], showAll: boolean, primary: Project | null) {
  const [git] = useState(() => new GitRepositories());
  useEffect(() => git.connect(), [git]);
  useEffect(() => git.setProjects(projects, showAll, primary), [git, projects, showAll, primary]);
  return git;
}

export function useGitProject(git: GitRepositories, project: Project | null) {
  const context = useSyncExternalStore(git.subscribe, () => git.getProject(project));
  const repository = useSyncExternalStore(git.subscribe, () =>
    git.getRepository(context?.repositoryId),
  );
  return { context, repository };
}
