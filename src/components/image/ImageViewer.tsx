import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { FileQuestion, Grid2x2, Maximize, RotateCcw, Scan, ZoomIn, ZoomOut } from "lucide-react";
import { t, useLanguage } from "../../lib/i18n";
import {
  clampZoom,
  fitZoom,
  initialZoom,
  stepZoom,
  zoomAt,
  zoomLabel,
  type ImageView,
} from "./imageZoom";
import "./ImageViewer.css";

const PADDING = 32;
const CHESSBOARD_KEY = "gaze.imageViewer.chessboard";
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "webp", "ico", "bmp"]);

/** 按扩展名判断二进制图片；SVG 是文本，仍走源码编辑器。 */
export function isImageFile(name: string): boolean {
  const dot = name.lastIndexOf(".");
  return dot > 0 && IMAGE_EXTENSIONS.has(name.slice(dot + 1).toLowerCase());
}

function storedChessboard(): boolean {
  try {
    return localStorage.getItem(CHESSBOARD_KEY) !== "false";
  } catch {
    return true;
  }
}

/** 图片查看器的资源地址，与 Markdown 预览共用 gaze-image 协议的文件模式。 */
export function imageFileUrl(projectId: string, path: string): string {
  const query = new URLSearchParams({ projectId, path });
  return `${convertFileSrc("", "gaze-image")}?${query}`;
}

interface ImageViewerProps {
  projectId: string;
  path: string;
  name: string;
  size: number;
  reloadToken: number;
}

export function ImageViewer({ projectId, path, name, size, reloadToken }: ImageViewerProps) {
  useLanguage();
  const src = useMemo(() => imageFileUrl(projectId, path), [projectId, path]);
  const [nonce, setNonce] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [view, setView] = useState<ImageView | null>(null);
  const [dragging, setDragging] = useState(false);
  const [chessboard, setChessboard] = useState(storedChessboard);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const reload = useCallback(() => {
    setError(null);
    setNatural(null);
    setView(null);
    setNonce((value) => value + 1);
  }, []);

  // 外部修改（reloadToken）或切换到其他文件时重新从磁盘读取。
  useEffect(() => {
    reload();
  }, [reloadToken, src, reload]);

  const centered = useCallback(
    (z: number): ImageView => {
      const el = canvasRef.current;
      const width = (natural?.w ?? 0) * z;
      const height = (natural?.h ?? 0) * z;
      return {
        z,
        x: ((el?.clientWidth ?? 0) - width) / 2,
        y: ((el?.clientHeight ?? 0) - height) / 2,
      };
    },
    [natural],
  );

  const available = () => {
    const el = canvasRef.current;
    return {
      w: (el?.clientWidth ?? 0) - PADDING,
      h: (el?.clientHeight ?? 0) - PADDING,
    };
  };

  const zoomStep = (direction: 1 | -1) => {
    const el = canvasRef.current;
    if (!el) return;
    setView(
      (value) =>
        value &&
        zoomAt(value, stepZoom(value.z, direction), el.clientWidth / 2, el.clientHeight / 2),
    );
  };

  const fit = () => {
    if (!natural) return;
    const area = available();
    setView(centered(fitZoom(natural.w, natural.h, area.w, area.h)));
  };

  const toggleChessboard = () => {
    setChessboard((value) => {
      const next = !value;
      try {
        localStorage.setItem(CHESSBOARD_KEY, String(next));
      } catch {
        // 仅查看器偏好，存储不可用时保持会话内状态。
      }
      return next;
    });
  };

  // React 的 wheel 是 passive 监听，preventDefault 会被忽略，必须用原生监听。
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      if (event.metaKey || event.ctrlKey) {
        const factor = Math.exp(-event.deltaY * (event.deltaMode === 0 ? 0.01 : 0.33));
        setView(
          (value) =>
            value &&
            zoomAt(
              value,
              clampZoom(value.z * factor),
              event.clientX - rect.left,
              event.clientY - rect.top,
            ),
        );
      } else {
        setView(
          (value) => value && { ...value, x: value.x - event.deltaX, y: value.y - event.deltaY },
        );
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [src, nonce, error]);

  const onPointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0 && event.button !== 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    setDragging(true);
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    drag.current = { ...current, x: event.clientX, y: event.clientY };
    setView((value) => value && { ...value, x: value.x + dx, y: value.y + dy });
  };
  const endDrag = (event: ReactPointerEvent) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  };

  const applyNatural = (naturalWidth: number, naturalHeight: number) => {
    // 无内在尺寸的 SVG 报 0×0，给一个可用大小。
    const w = naturalWidth || 300;
    const h = naturalHeight || 150;
    setNatural({ w, h });
    const area = available();
    const z = initialZoom(w, h, area.w, area.h);
    const el = canvasRef.current;
    setView(
      (value) =>
        value ?? {
          z,
          x: ((el?.clientWidth ?? 0) - w * z) / 2,
          y: ((el?.clientHeight ?? 0) - h * z) / 2,
        },
    );
  };

  const z = view?.z ?? 1;

  return (
    <div className="image-viewer">
      <div className="image-viewer-toolbar" role="toolbar" aria-label={t("图片查看")}>
        <div className="image-viewer-actions">
          <button
            type="button"
            className={`image-viewer-button${chessboard ? " is-active" : ""}`}
            title={t("透明棋盘格")}
            aria-label={t("透明棋盘格")}
            aria-pressed={chessboard}
            onClick={toggleChessboard}
          >
            <Grid2x2 size={14} />
          </button>
          <button
            type="button"
            className="image-viewer-button"
            title={t("从磁盘重新加载")}
            aria-label={t("从磁盘重新加载")}
            onClick={reload}
          >
            <RotateCcw size={14} />
          </button>
          <span className="image-viewer-divider" />
          <button
            type="button"
            className="image-viewer-button"
            title={t("放大")}
            aria-label={t("放大")}
            onClick={() => zoomStep(1)}
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            className="image-viewer-button"
            title={t("缩小")}
            aria-label={t("缩小")}
            onClick={() => zoomStep(-1)}
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            className="image-viewer-button"
            title={t("实际大小")}
            aria-label={t("实际大小")}
            disabled={!natural}
            onClick={() => setView(centered(1))}
          >
            <Scan size={14} />
          </button>
          <button
            type="button"
            className="image-viewer-button"
            title={t("适应窗口")}
            aria-label={t("适应窗口")}
            disabled={!natural}
            onClick={fit}
          >
            <Maximize size={14} />
          </button>
        </div>
        <div className="image-viewer-info">
          {natural && (
            <span>
              {natural.w} × {natural.h}
            </span>
          )}
          <span>{formatBytes(size)}</span>
          {view && <span>{zoomLabel(z)}</span>}
        </div>
      </div>
      {error ? (
        <div className="reader-state">
          <FileQuestion size={30} />
          <h2>{t("无法显示图片")}</h2>
          <p>{error}</p>
          <button className="button" onClick={reload}>
            <RotateCcw size={14} />
            {t("重试")}
          </button>
        </div>
      ) : (
        <div
          ref={canvasRef}
          className={`image-viewer-canvas${dragging ? " is-dragging" : ""}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <img
            key={nonce}
            src={src}
            alt={name}
            draggable={false}
            className={`image-viewer-image${chessboard ? " is-chessboard" : ""}${z >= 4 ? " is-pixelated" : ""}`}
            style={
              natural && view
                ? {
                    width: natural.w,
                    height: natural.h,
                    transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
                  }
                : { visibility: "hidden" }
            }
            onLoad={(event) =>
              applyNatural(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)
            }
            onError={() => setError(t("图片已损坏、格式不受支持或读取失败。"))}
          />
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MiB`;
}
