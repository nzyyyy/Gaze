import { useSyncExternalStore } from "react";
import { t as tr, useLanguage } from "../../lib/i18n";
import type { Project } from "../../lib/types";
import type { GitRepositories } from "../hooks/useGitRepositories";
import { shortOid } from "../types";

export function GitProjectList({
  git,
  projects,
  selectedProjectId,
  onSelect,
}: {
  git: GitRepositories;
  projects: Project[];
  selectedProjectId?: string;
  onSelect: (project: Project) => void;
}) {
  useLanguage();
  useSyncExternalStore(git.subscribe, git.getRevision);

  return (
    <section className="gaze-git-workspace git-sidebar-workspace" aria-label={tr("Git 管理列表")}>
      <nav className="git-projects" aria-label={tr("Git 项目")}>
        <div className="git-projects-heading">
          {tr("已导入项目")}
          <span>{projects.length}</span>
        </div>
        <ul>
          {projects.map((project) => {
            const context = git.getProject(project);
            const status = git.getRepository(context?.repositoryId);
            const error = status?.error ?? context?.error;
            const summary = status?.summary;
            const files = error
              ? undefined
              : status?.snapshot?.files.filter((file) => !file.ignored);
            const changed = !!files?.length;
            const conflict = files?.some((file) => file.conflict);
            const additions = files?.reduce((total, file) => total + (file.additions ?? 0), 0) ?? 0;
            const deletions = files?.reduce((total, file) => total + (file.deletions ?? 0), 0) ?? 0;
            const unknown =
              files?.filter((file) => file.additions == null || file.deletions == null).length ?? 0;
            return (
              <li key={project.id}>
                <button
                  className={`git-project-row${changed ? " has-changes" : ""}${conflict ? " has-conflicts" : ""}`}
                  aria-current={project.id === selectedProjectId ? "true" : undefined}
                  data-tooltip={tr("{0} · 整个仓库{1}", project.root, error ? ` · ${error}` : "")}
                  onClick={() => onSelect(project)}
                >
                  <span className="git-project-heading">
                    <strong>{project.name}</strong>
                    {!error && summary && (summary.ahead > 0 || summary.behind > 0) && (
                      <span
                        className="git-sync-counts"
                        data-tooltip={tr("同步数量来自本地跟踪引用；Fetch 后更新。")}
                      >
                        {summary.ahead > 0 && (
                          <span
                            className="git-sync-count has-pending"
                            aria-label={tr("待推送 {0} 个提交", summary.ahead)}
                          >
                            ↑{summary.ahead}
                          </span>
                        )}
                        {summary.behind > 0 && (
                          <span
                            className="git-sync-count has-pending"
                            aria-label={tr("待拉取 {0} 个提交", summary.behind)}
                          >
                            ↓{summary.behind}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                  <span className="git-project-branch">
                    {summary?.branch ||
                      (summary?.headOid
                        ? tr("分离 HEAD · {0}", shortOid(summary.headOid))
                        : summary
                          ? tr("尚无提交")
                          : error
                            ? tr("Git 不可用")
                            : tr("正在读取…"))}
                  </span>
                  {changed && (
                    <span
                      className="git-project-stats"
                      aria-label={tr(
                        "新增 {0} 行，删除 {1} 行{2}",
                        additions,
                        deletions,
                        unknown ? tr("，{0} 个文件无法统计行数", unknown) : "",
                      )}
                    >
                      <span className="git-project-additions">+{additions}</span>
                      <span className="git-project-deletions">−{deletions}</span>
                      {unknown > 0 && (
                        <span data-tooltip={tr("{0} 个文件无法统计行数", unknown)}>*</span>
                      )}
                    </span>
                  )}
                  <small>
                    {error
                      ? tr("读取失败")
                      : files
                        ? changed
                          ? tr("{0} 个变更{1}", files.length, conflict ? tr(" · 含冲突") : "")
                          : tr("工作区干净")
                        : summary?.kind === "bare"
                          ? tr("裸仓库 · 只读")
                          : ""}
                  </small>
                </button>
              </li>
            );
          })}
        </ul>
        {!projects.length && <p className="pane-empty">{tr("请先导入项目。")}</p>}
      </nav>
    </section>
  );
}
