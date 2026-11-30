use super::{
    git::{capabilities, ongoing_state, Git},
    models::*,
    working_tree, AppState,
};
use std::{path::Path, sync::atomic::Ordering};
use tauri::State;
pub(crate) fn repository_summary_with_snapshot(
    git: &Git,
    record: &RepositoryRecord,
    snapshot_id: u64,
) -> (RepositorySummary, Option<WorkingTreeSnapshot>) {
    let missing = || RepositorySummary {
        id: record.id,
        path: record.path.clone(),
        name: record.name.clone(),
        group: record.group.clone(),
        favorite: record.favorite,
        order: record.order,
        kind: RepositoryKind::Missing,
        capabilities: capabilities(RepositoryKind::Missing),
        branch: None,
        head_oid: None,
        changed_count: 0,
        conflict_count: 0,
        ahead: 0,
        behind: 0,
        last_commit: None,
        ongoing: None,
        error: Some("Repository path is unavailable. Relocate or remove this entry.".into()),
    };
    let path = Path::new(&record.path);
    let Ok(inspection) = git.inspect_repository(path) else {
        return (missing(), None);
    };
    if inspection.root != path {
        return (missing(), None);
    }
    let kind = if inspection.bare {
        RepositoryKind::Bare
    } else {
        RepositoryKind::WorkTree
    };
    let root = &inspection.root;
    let current_branch = || {
        git.text(root, &["branch", "--show-current"])
            .ok()
            .filter(|branch| !branch.is_empty())
    };
    let (snapshot, branch, head_oid, ahead, behind, error) = if inspection.bare {
        let (ahead, behind) = git
            .text(
                root,
                &["rev-list", "--left-right", "--count", "HEAD...@{upstream}"],
            )
            .ok()
            .and_then(|counts| {
                let mut counts = counts.split_whitespace();
                Some((counts.next()?.parse().ok()?, counts.next()?.parse().ok()?))
            })
            .unwrap_or((0, 0));
        (
            None,
            current_branch(),
            git.text(root, &["rev-parse", "--verify", "HEAD"]).ok(),
            ahead,
            behind,
            None,
        )
    } else {
        match working_tree::read_repository_status(git, record.id, root, snapshot_id) {
            Ok((snapshot, info)) => {
                let branch = if info.head.as_deref() == Some("(detached)") {
                    // A branch can also be named literally `(detached)`.
                    current_branch()
                } else {
                    info.head
                };
                let head_oid = snapshot.head_oid.clone();
                (
                    Some(snapshot),
                    branch,
                    head_oid,
                    info.ahead,
                    info.behind,
                    None,
                )
            }
            Err(error) => (None, None, None, 0, 0, Some(error)),
        }
    };
    let (changed_count, conflict_count) = snapshot
        .as_ref()
        .map(|snapshot| {
            (
                snapshot.files.len(),
                snapshot.files.iter().filter(|file| file.conflict).count(),
            )
        })
        .unwrap_or((0, 0));
    let summary = RepositorySummary {
        id: record.id,
        path: record.path.clone(),
        name: record.name.clone(),
        group: record.group.clone(),
        favorite: record.favorite,
        order: record.order,
        kind: kind.clone(),
        capabilities: capabilities(kind),
        branch,
        last_commit: head_oid.as_deref().and_then(|oid| {
            git.text(root, &["log", "-1", "--format=%s", oid, "--"])
                .ok()
        }),
        head_oid,
        changed_count,
        conflict_count,
        ahead,
        behind,
        ongoing: ongoing_state(&inspection.git_dir),
        error,
    };
    (summary, snapshot)
}

#[tauri::command(async)]
pub(crate) fn refresh_repository(
    repository_id: RepositoryId,
    state: State<'_, AppState>,
) -> Result<RepositoryRefresh, String> {
    let snapshot_id = state.next_snapshot_id.fetch_add(1, Ordering::Relaxed);
    let git = state.git()?;
    let (summary, mut snapshot) =
        repository_summary_with_snapshot(&git, &state.record(repository_id)?, snapshot_id);
    if let Some(snapshot) = snapshot.as_mut() {
        working_tree::attach_line_stats(&git, Path::new(&summary.path), &mut snapshot.files);
        working_tree::cache_snapshot(&state, snapshot)?;
    }
    Ok(RepositoryRefresh { summary, snapshot })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::git_workspace::test_util::{commit_file, git_ok, init_repo};

    fn record(root: &Path) -> RepositoryRecord {
        RepositoryRecord {
            id: 1,
            path: root.canonicalize().unwrap().to_str().unwrap().into(),
            name: "Test".into(),
            group: None,
            favorite: false,
            order: 0,
        }
    }

    #[test]
    fn status_headers_supply_branch_head_and_tracking_counts() {
        let dir = tempfile::tempdir().unwrap();
        let git = Git::discover(None).unwrap();
        init_repo(&git, dir.path());
        let root = dir.path();
        let record = record(root);

        let (unborn, snapshot) = repository_summary_with_snapshot(&git, &record, 1);
        assert_eq!(unborn.branch.as_deref(), Some("main"));
        assert!(snapshot.unwrap().head_oid.is_none());
        assert!(unborn.last_commit.is_none());

        commit_file(&git, root, "base.txt", "base\n", "base");
        git_ok(&git, root, &["switch", "-c", "upstream"]);
        commit_file(&git, root, "remote.txt", "remote\n", "remote");
        git_ok(
            &git,
            root,
            &["update-ref", "refs/remotes/origin/main", "HEAD"],
        );
        git_ok(&git, root, &["switch", "main"]);
        commit_file(&git, root, "local.txt", "local\n", "local");
        git_ok(&git, root, &["remote", "add", "origin", "."]);
        git_ok(&git, root, &["branch", "--set-upstream-to=origin/main"]);
        git_ok(&git, root, &["config", "status.aheadBehind", "false"]);
        std::fs::write(root.join("local.txt"), "edit\n").unwrap();

        let (main, snapshot) = repository_summary_with_snapshot(&git, &record, 2);
        let snapshot = snapshot.unwrap();
        assert_eq!(main.branch.as_deref(), Some("main"));
        assert_eq!((main.ahead, main.behind), (1, 1));
        assert_eq!(main.head_oid, snapshot.head_oid);
        assert_eq!(main.last_commit.as_deref(), Some("local"));
        assert_eq!(snapshot.files[0].path, "local.txt");

        git_ok(&git, root, &["switch", "--detach"]);
        assert!(repository_summary_with_snapshot(&git, &record, 3)
            .0
            .branch
            .is_none());
        git_ok(&git, root, &["switch", "-c", "(detached)"]);
        assert_eq!(
            repository_summary_with_snapshot(&git, &record, 4)
                .0
                .branch
                .as_deref(),
            Some("(detached)")
        );
    }

    #[test]
    fn bare_status_has_no_snapshot_and_a_missing_root_does_not_read_its_parent() {
        let dir = tempfile::tempdir().unwrap();
        let git = Git::discover(None).unwrap();
        init_repo(&git, dir.path());

        let removed = dir.path().join("removed");
        std::fs::create_dir(&removed).unwrap();
        let (summary, snapshot) = repository_summary_with_snapshot(&git, &record(&removed), 1);
        assert_eq!(summary.kind, RepositoryKind::Missing);
        assert!(snapshot.is_none());

        let bare = dir.path().join("bare.git");
        git_ok(
            &git,
            dir.path(),
            &["init", "--bare", "-b", "main", "bare.git"],
        );
        let (summary, snapshot) = repository_summary_with_snapshot(&git, &record(&bare), 2);
        assert_eq!(summary.kind, RepositoryKind::Bare);
        assert_eq!(summary.branch.as_deref(), Some("main"));
        assert!(snapshot.is_none());
    }
}
