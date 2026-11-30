import { useSyncExternalStore } from "react";
import { t as tr, useLanguage } from "../../lib/i18n";
import type { Project } from "../../lib/types";
import { shortOid } from "../types";
import type { GitRepositories } from "./useGitRepositories";

export function useProjectBranch(git: GitRepositories, project: Project | null) {
  useLanguage();
  return useSyncExternalStore(git.subscribe, () => {
    const repository = git.getRepository(git.getProject(project)?.repositoryId);
    const summary = repository?.summary;
    if (repository?.error) return null;
    return (
      summary?.branch ||
      (summary?.headOid ? tr("分离 HEAD · {0}", shortOid(summary.headOid)) : null)
    );
  });
}
