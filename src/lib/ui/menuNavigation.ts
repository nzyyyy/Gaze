export function menuButtonAtPointer(event: Pick<PointerEvent, "pointerType" | "target">) {
  if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
  return event.target.closest<HTMLButtonElement>("button:not(:disabled)");
}

export function navigateMenuButtons(
  menu: HTMLElement,
  event: Pick<KeyboardEvent, "key" | "preventDefault">,
  active: Element | null = document.activeElement,
) {
  const { key } = event;
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return false;
  const buttons = [...menu.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
  if (!buttons.length) return false;
  const index = buttons.findIndex((button) => button === active);
  const down = key === "ArrowDown";
  const next =
    key === "Home" || (index < 0 && down)
      ? 0
      : key === "End" || index < 0
        ? buttons.length - 1
        : (index + (down ? 1 : -1) + buttons.length) % buttons.length;
  event.preventDefault();
  buttons[next]?.focus();
  return true;
}
