/** 图片查看器缩放：参考 IDEA 的步进、适应窗口与锚点缩放，数学模型借鉴 OpenIDEA。 */

export const MIN_ZOOM = 1 / 32;
export const MAX_ZOOM = 64;
const STEP = 1.25;

export const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

/** 下一个步进缩放值；跨过 100% 时吸附，保证实际大小总能步进到达。 */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  const next = direction > 0 ? zoom * STEP : zoom / STEP;
  if ((zoom < 1 && next > 1) || (zoom > 1 && next < 1)) return 1;
  return clampZoom(next);
}

/** 在 availWidth × availHeight 内完整显示图片的最大缩放。 */
export function fitZoom(
  width: number,
  height: number,
  availWidth: number,
  availHeight: number,
): number {
  if (width <= 0 || height <= 0 || availWidth <= 0 || availHeight <= 0) return 1;
  return clampZoom(Math.min(availWidth / width, availHeight / height));
}

/** 初始缩放：默认实际大小，放不下才缩小适应。 */
export function initialZoom(
  width: number,
  height: number,
  availWidth: number,
  availHeight: number,
): number {
  return Math.min(1, fitZoom(width, height, availWidth, availHeight));
}

export const zoomLabel = (zoom: number) => `${Math.round(zoom * 100)}%`;

/** 平移/缩放状态：图片左上角相对画布偏移（px）与缩放比。 */
export interface ImageView {
  z: number;
  x: number;
  y: number;
}

/** 缩放到 z，保持画布 (px, py) 下的图片点不动。 */
export function zoomAt(view: ImageView, z: number, px: number, py: number): ImageView {
  const k = z / view.z;
  return { z, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
}
