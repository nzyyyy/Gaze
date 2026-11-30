import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import type { Text } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

export function useMarkdownScrollSync(
  rootRef: RefObject<HTMLDivElement | null>,
  view: EditorView | null,
  document: Text | null,
  split: boolean,
) {
  const sync = useRef<{ pause: () => void; refresh: (document: Text | null) => void }>(null);
  const following = useRef(true);

  useLayoutEffect(() => {
    if (!split) following.current = true;
  }, [split]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const article = root?.querySelector(".markdown-body");
    if (!view || !root || !article) return;

    const source = view.scrollDOM;
    let document: Text | null = null;
    let anchors: { offset: number; element: Element }[] = [];
    let frame: number | null = null;
    let sourceTop = source.scrollTop;
    let sourceWidth = source.clientWidth;
    let sourceHeight = source.clientHeight;
    let previewTop = root.scrollTop;
    const previewEnd = () => Math.max(0, root.scrollHeight - root.clientHeight);

    const align = () => {
      frame = null;
      if (!following.current || !document || view.state.doc !== document) return;
      const end = previewEnd();
      let top = 0;
      const scrollTop = source.scrollTop;
      if (scrollTop > 0 && source.scrollHeight - source.clientHeight - scrollTop <= 1) {
        top = end;
      } else if (scrollTop > 0 && anchors.length) {
        const height = Math.max(0, source.getBoundingClientRect().top - view.documentTop);
        const block = view.lineBlockAtHeight(height);
        const line = document.lineAt(block.from);
        const progress = Math.min(1, Math.max(0, (height - block.top) / Math.max(1, block.height)));
        const offset = line.from + progress * (line.length + Number(line.to < document.length));

        let left = 0;
        let right = anchors.length;
        while (left < right) {
          const middle = (left + right) >>> 1;
          if (anchors[middle]!.offset <= offset) left = middle + 1;
          else right = middle;
        }
        const before = anchors[left - 1];
        const after = anchors[left];
        const origin = root.getBoundingClientRect().top + root.clientTop - root.scrollTop;
        const startY = before ? before.element.getBoundingClientRect().top - origin : 0;
        const endY = after ? after.element.getBoundingClientRect().top - origin : end;
        const startOffset = before?.offset ?? 0;
        const endOffset = after?.offset ?? document.length;
        top =
          startY +
          ((endY - startY) * (offset - startOffset)) / Math.max(1, endOffset - startOffset);
      }
      root.scrollTop = Math.max(0, Math.min(end, top));
      previewTop = root.scrollTop;
    };

    const schedule = () => {
      if (following.current && frame === null) frame = requestAnimationFrame(align);
    };
    const pause = () => {
      following.current = false;
    };
    const onSourceScroll = () => {
      if (sourceTop === source.scrollTop) return;
      const resized = sourceWidth !== source.clientWidth || sourceHeight !== source.clientHeight;
      const clamped = sourceTop > source.scrollHeight - source.clientHeight;
      sourceTop = source.scrollTop;
      if (!resized && !clamped) {
        previewTop = root.scrollTop;
        following.current = true;
      }
      schedule();
    };
    const onPreviewScroll = () => {
      const top = root.scrollTop;
      // Resizing can clamp scrollTop without any input from the user.
      if (Math.abs(top - Math.min(previewTop, previewEnd())) > 1) pause();
      previewTop = top;
    };

    sync.current = {
      pause,
      refresh(nextDocument) {
        document = nextDocument;
        anchors = [];
        let previousOffset = -1;
        for (const element of article.children) {
          const value = element.getAttribute("data-source-offset");
          if (value === null) continue;
          const offset = Number(value);
          if (offset <= previousOffset) continue;
          anchors.push({ offset, element });
          previousOffset = offset;
        }
        schedule();
      },
    };
    source.addEventListener("scroll", onSourceScroll, { passive: true });
    root.addEventListener("scroll", onPreviewScroll, { passive: true });
    const observer = new ResizeObserver(() => {
      if (sourceWidth !== source.clientWidth || sourceHeight !== source.clientHeight) {
        sourceWidth = source.clientWidth;
        sourceHeight = source.clientHeight;
        sourceTop = source.scrollTop;
      }
      schedule();
    });
    observer.observe(source);
    observer.observe(root);
    observer.observe(article);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      source.removeEventListener("scroll", onSourceScroll);
      root.removeEventListener("scroll", onPreviewScroll);
      sync.current = null;
    };
  }, [rootRef, view]);

  useLayoutEffect(() => {
    sync.current?.refresh(document);
  }, [view, document]);

  return useCallback(() => sync.current?.pause(), []);
}
