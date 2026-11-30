import { useMemo, useSyncExternalStore } from "react";
import { useLanguage } from "../../lib/i18n";
import type { Project } from "../../lib/types";
import { fileTreeStatus } from "../fileTreeStatus";
import type { GitRepositories } from "./useGitRepositories";

export function useFileTreeGit(git: GitRepositories, projects: Project[]) {
  const language = useLanguage();
  const revision = useSyncExternalStore(git.subscribe, git.getRevision);
  return useMemo(() => {
    const statuses = new Map<string, ReturnType<typeof fileTreeStatus>>();
    for (const project of projects) {
      const context = git.getProject(project);
      const repository = git.getRepository(context?.repositoryId);
      if (context && repository?.snapshot && !repository.error) {
        statuses.set(project.id, fileTreeStatus(repository.snapshot.files, context.prefix));
      }
    }
    return statuses;
  }, [git, projects, revision, language]);
}
