import { Sparkles } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { t, useLanguage } from "../../lib/i18n";
import { aiCompletionApi } from "../../plugins/ai-completion-api";
import type { AiCompletionUsage } from "../../plugins/ai-completion-config";

export function AiCompletionStatus({ model }: { model: string }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties | null>(null);
  const open = position !== null;

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const close = () => setPosition(null);
    const dismiss = (event: Event) => {
      if (
        event.target instanceof Node &&
        !trigger.current?.contains(event.target) &&
        !panel.current?.contains(event.target)
      ) {
        close();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const toggle = () => {
    if (open) {
      setPosition(null);
      trigger.current?.focus();
      return;
    }
    const rect = trigger.current!.getBoundingClientRect();
    const width = Math.min(272, window.innerWidth - 16);
    setPosition({
      width,
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
      bottom: window.innerHeight - rect.top + 6,
      maxHeight: Math.max(0, rect.top - 14),
    });
  };

  return (
    <>
      <button
        ref={trigger}
        className="statusbar-button ai-completion-status"
        type="button"
        aria-label={t("AI 补全已启用")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        data-tooltip={open ? undefined : t("AI 补全已启用")}
        onClick={toggle}
      >
        <Sparkles size={12} aria-hidden="true" />
        <span>{t("AI 补全")}</span>
      </button>
      {position &&
        createPortal(
          <div
            ref={panel}
            id={id}
            role="dialog"
            aria-labelledby={`${id}-title`}
            tabIndex={-1}
            className="ai-completion-usage"
            style={position}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              event.preventDefault();
              event.stopPropagation();
              setPosition(null);
              trigger.current?.focus();
            }}
          >
            <h2 id={`${id}-title`}>{t("AI 行内补全")}</h2>
            <dl>
              <dt>{t("当前模型")}</dt>
              <dd className="ai-completion-model">{model || "—"}</dd>
            </dl>
            <AiCompletionMetrics model={model} />
          </div>,
          document.body,
        )}
    </>
  );
}

function AiCompletionMetrics({ model }: { model: string }) {
  const language = useLanguage();
  const [usage, setUsage] = useState<AiCompletionUsage>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: number;
    const refresh = async () => {
      try {
        const usage = await aiCompletionApi.getUsage(model);
        if (stopped) return;
        setUsage(usage);
        setFailed(false);
      } catch {
        if (stopped) return;
        setFailed(true);
      }
      timer = window.setTimeout(refresh, 1000);
    };
    void refresh();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [model]);

  const format = (value?: number | null) =>
    value?.toLocaleString(language, { maximumFractionDigits: 0 }) ?? "—";
  const ms = usage?.averageDurationMs;

  return (
    <>
      <dl className="ai-completion-metrics">
        <dt>{t("调用次数")}</dt>
        <dd>{usage ? t("{0} 次", format(usage.calls)) : "—"}</dd>
        <dt>{t("累计 Token")}</dt>
        <dd>{format(usage?.totalTokens)}</dd>
        <dt>{t("平均每次 Token")}</dt>
        <dd>{format(usage?.averageTokens)}</dd>
        <dt>{t("平均调用耗时")}</dt>
        <dd>{ms != null ? `${format(ms)} ms` : "—"}</dd>
      </dl>
      {failed && <p role="status">{t("用量暂时无法读取")}</p>}
    </>
  );
}
