import { describe, expect, it } from "vitest";
import {
  clampZoom,
  fitZoom,
  initialZoom,
  MAX_ZOOM,
  MIN_ZOOM,
  stepZoom,
  zoomAt,
  zoomLabel,
} from "./imageZoom";

describe("clampZoom", () => {
  it("限制在最小和最大缩放之间", () => {
    expect(clampZoom(0)).toBe(MIN_ZOOM);
    expect(clampZoom(1000)).toBe(MAX_ZOOM);
    expect(clampZoom(1.5)).toBe(1.5);
  });
});

describe("stepZoom", () => {
  it("按 1.25 倍步进", () => {
    expect(stepZoom(1, 1)).toBe(1.25);
    expect(stepZoom(1, -1)).toBe(0.8);
  });

  it("跨过 100% 时吸附到实际大小", () => {
    expect(stepZoom(0.8, 1)).toBe(1);
    expect(stepZoom(1.25, -1)).toBe(1);
  });

  it("不越过缩放边界", () => {
    expect(stepZoom(MAX_ZOOM, 1)).toBe(MAX_ZOOM);
    expect(stepZoom(MIN_ZOOM, -1)).toBe(MIN_ZOOM);
  });
});

describe("fitZoom", () => {
  it("取宽高方向较小的适应比例", () => {
    expect(fitZoom(400, 200, 200, 200)).toBe(0.5);
    expect(fitZoom(200, 400, 200, 200)).toBe(0.5);
  });

  it("尺寸无效时回退为实际大小", () => {
    expect(fitZoom(0, 200, 200, 200)).toBe(1);
    expect(fitZoom(400, 200, 0, 200)).toBe(1);
  });
});

describe("initialZoom", () => {
  it("小图默认实际大小", () => {
    expect(initialZoom(100, 100, 500, 500)).toBe(1);
  });

  it("放不下的图片缩小适应", () => {
    expect(initialZoom(1000, 500, 500, 500)).toBe(0.5);
  });
});

describe("zoomAt", () => {
  it("保持锚点下的图片位置不动", () => {
    const view = { z: 1, x: 10, y: 20 };
    const next = zoomAt(view, 2, 110, 120);
    // 缩放前锚点对应图片坐标 (100, 100)，缩放后仍应位于 (110, 120)。
    expect(next.x + 100 * next.z).toBeCloseTo(110);
    expect(next.y + 100 * next.z).toBeCloseTo(120);
    expect(next.z).toBe(2);
  });
});

describe("zoomLabel", () => {
  it("显示百分比", () => {
    expect(zoomLabel(1)).toBe("100%");
    expect(zoomLabel(0.5)).toBe("50%");
  });
});
