import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { menuButtonAtPointer, navigateMenuButtons } from "../../lib/ui/menuNavigation";
import "./ContextMenu.css";

export interface MenuTarget {
  x: number;
  y: number;
  trigger: HTMLElement;
  focusFirstItem?: boolean;
}

export function ContextMenu({
  target,
  label,
  onClose,
  children,
  className,
}: {
  target: MenuTarget;
  label: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    for (const button of menu.querySelectorAll("button")) {
      const label = button.querySelector("[data-menu-label]");
      const text = (label ?? button).textContent?.trim() ?? "";
      button.dataset.tooltip = button.getAttribute("aria-label") ?? text;
      if (button.dataset.tooltip === text)
        button.dataset.tooltipOverflow = label ? "[data-menu-label]" : "";
      else delete button.dataset.tooltipOverflow;
    }
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(target.x, window.innerWidth - width - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(target.y, window.innerHeight - height - 8))}px`;
  });
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const first = target.focusFirstItem
      ? menu.querySelector<HTMLButtonElement>("button:not(:disabled)")
      : null;
    (first ?? menu).focus({ preventScroll: true });
    return () => {
      if (target.trigger.isConnected) target.trigger.focus();
    };
  }, [target]);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("resize", onClose);
    return () => {
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);
  return createPortal(
    <div
      className={className ? `file-tree-menu ${className}` : "file-tree-menu"}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      ref={menuRef}
      onContextMenu={(event) => event.preventDefault()}
      onPointerMove={(event) => {
        const button = menuButtonAtPointer(event);
        if (button && button !== document.activeElement) button.focus({ preventScroll: true });
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape" || event.key === "Tab") {
          event.preventDefault();
          onClose();
        } else navigateMenuButtons(event.currentTarget, event);
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
