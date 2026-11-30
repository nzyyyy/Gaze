import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { HistoryPane } from "./HistoryPane";

it("marks the current branch and navigates from the branch hovered while filtering", async () => {
  const user = userEvent.setup();
  const onBranchChange = vi.fn();
  render(
    <HistoryPane
      branches={["main", "dev"].map((name) => ({
        name,
        current: name === "main",
        remote: false,
        oid: "abcdef12",
        upstream: null,
        committedAt: null,
      }))}
      branchRef={null}
      onBranchChange={onBranchChange}
      commits={[]}
      loading={false}
      hasMore={false}
      onLoadMore={vi.fn()}
      onSelect={vi.fn()}
      onRun={vi.fn()}
    />,
  );
  const current = screen.getByRole("button", { name: "main (current)", hidden: true });
  expect(current).toHaveTextContent(/^main$/);
  expect(current.firstElementChild?.tagName).toBe("svg");
  expect(current.firstElementChild).toHaveAttribute("aria-hidden", "true");
  const dev = screen.getByRole("button", { name: "dev", hidden: true });
  expect(dev.querySelector("svg")).toBeNull();

  const search = screen.getByRole("searchbox", { name: "Search branches", hidden: true });
  const popover = search.closest<HTMLElement>("[popover]")!;
  popover.showPopover = () => popover.removeAttribute("popover");
  popover.hidePopover = () => popover.setAttribute("popover", "auto");
  await user.click(screen.getByRole("button", { name: "History branch" }));
  await user.hover(current);
  expect(search).toHaveFocus();
  expect(current).toHaveAttribute("data-pointer-active");
  await user.keyboard("{ArrowDown}");
  expect(dev).toHaveFocus();
  expect(current).not.toHaveAttribute("data-pointer-active");
  fireEvent.pointerMove(current, { pointerType: "mouse" });
  expect(current).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(onBranchChange).toHaveBeenCalledWith("refs/heads/main");
});

it.each([
  ["fix: 搜索提交", "message"],
  ["bad", "message"],
  ["abcdg", "message"],
  ["ab cd", "message"],
  ["a".repeat(65), "message"],
  ["abcd", "sha"],
  ["ABCDEF12", "sha"],
  ["a".repeat(40), "sha"],
  ["a".repeat(64), "sha"],
  ["  abcdef12  ", "sha"],
  ["  fix: search  ", "message"],
  ["   ", null],
])("automatically searches %j as %s", (query, type) => {
  const onSearch = vi.fn();
  render(
    <HistoryPane
      branches={[]}
      branchRef={null}
      onBranchChange={vi.fn()}
      commits={[]}
      loading={false}
      hasMore={false}
      onLoadMore={vi.fn()}
      onSelect={vi.fn()}
      onRun={vi.fn()}
      onSearch={onSearch}
    />,
  );
  const input = screen.getByRole("searchbox", { name: "Search message or SHA" });
  fireEvent.change(input, { target: { value: query } });
  fireEvent.submit(input.closest("form")!);
  expect(onSearch).toHaveBeenLastCalledWith(type ? { type, query: query.trim() } : null);
  expect(screen.queryByRole("button", { name: "SHA" })).not.toBeInTheDocument();
  if (type) {
    fireEvent.click(screen.getByRole("button", { name: "Clear commit search" }));
    expect(input).toHaveValue("");
    expect(onSearch).toHaveBeenLastCalledWith(null);
  }
});
