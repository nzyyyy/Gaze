import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES } from "../../lib/settings/preferences";
import { aiCompletionApi } from "../../plugins/ai-completion-api";
import { WorkspaceStatusBar } from "./WorkspaceStatusBar";

vi.mock("../../plugins/ai-completion-api", () => ({
  aiCompletionApi: { getUsage: vi.fn() },
}));

it("shows AI usage before the terminal only while the AI plugin is enabled", async () => {
  const user = userEvent.setup();
  const getUsage = vi.mocked(aiCompletionApi.getUsage);
  getUsage.mockResolvedValue({
    calls: 48,
    totalTokens: 30672,
    averageTokens: 639,
    averageDurationMs: 842,
  });
  const preferences = {
    ...DEFAULT_PREFERENCES,
    aiCompletionEnabled: true,
    aiCompletion: { ...DEFAULT_PREFERENCES.aiCompletion, model: " test-model " },
  };
  const props = {
    status: null,
    activeTab: null,
    navigationBusy: false,
    hasProjects: true,
    terminalOpen: false,
    onToggleTerminal: vi.fn(),
    onPythonChange: vi.fn(),
    onNotice: vi.fn(),
  };
  const { rerender } = render(<WorkspaceStatusBar {...props} preferences={preferences} />);
  const trigger = screen.getByRole("button", { name: "AI 补全已启用" });
  expect(trigger.nextElementSibling).toBe(screen.getByRole("button", { name: "终端" }));
  expect(getUsage).not.toHaveBeenCalled();

  await user.click(trigger);
  const panel = within(screen.getByRole("dialog", { name: "AI 行内补全" }));
  expect(await panel.findByText("30,672")).toBeVisible();
  expect(panel.getByText("test-model")).toBeVisible();
  expect(panel.getByText("48 次")).toBeVisible();
  expect(panel.getByText("639")).toBeVisible();
  expect(panel.getByText("842 ms")).toBeVisible();
  expect(panel.queryByText("本次启动")).not.toBeInTheDocument();
  expect(getUsage).toHaveBeenCalledWith("test-model");

  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  await user.click(trigger);
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  await user.click(trigger);
  rerender(
    <WorkspaceStatusBar {...props} preferences={{ ...preferences, aiCompletionEnabled: false }} />,
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(trigger).not.toBeInTheDocument();
});
