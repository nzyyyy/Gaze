import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/api/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tauri-apps/api/core")>()),
  convertFileSrc: (filePath: string, protocol = "asset") =>
    `${protocol}://localhost/${encodeURIComponent(filePath)}`,
}));

import { ImageViewer, imageFileUrl, isImageFile } from "./ImageViewer";

const props = {
  projectId: "p1",
  path: "img/logo.png",
  name: "logo.png",
  size: 2048,
  reloadToken: 0,
};

function viewerImage(): HTMLImageElement {
  return document.querySelector(".image-viewer-image") as HTMLImageElement;
}

beforeEach(() => {
  localStorage.clear();
});

describe("isImageFile", () => {
  it("识别位图扩展名并忽略大小写", () => {
    for (const name of ["a.png", "b.JPG", "c.jpeg", "d.gif", "e.webp", "f.ico", "g.bmp"]) {
      expect(isImageFile(name), name).toBe(true);
    }
  });

  it("SVG 与其他文件不进入图片查看器", () => {
    for (const name of ["a.svg", "b.md", "png", ".png", "archive.zip"]) {
      expect(isImageFile(name), name).toBe(false);
    }
  });
});

describe("imageFileUrl", () => {
  it("通过 gaze-image 协议携带项目与路径", () => {
    const url = imageFileUrl("external:temp", "img/中文.png");
    expect(url.startsWith("gaze-image://localhost/")).toBe(true);
    const query = new URLSearchParams(url.split("?")[1]);
    expect(query.get("projectId")).toBe("external:temp");
    expect(query.get("path")).toBe("img/中文.png");
  });
});

describe("ImageViewer", () => {
  it("渲染图片并显示文件大小", () => {
    render(<ImageViewer {...props} />);
    const img = viewerImage();
    expect(img).not.toBeNull();
    expect(img.getAttribute("src")).toContain("gaze-image://localhost/");
    expect(screen.getByText("2.0 KiB")).toBeInTheDocument();
  });

  it("加载后显示尺寸与初始缩放，无内在尺寸时回退", () => {
    render(<ImageViewer {...props} />);
    fireEvent.load(viewerImage());
    expect(screen.getByText("300 × 150")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("步进缩放并吸附到 100%", () => {
    render(<ImageViewer {...props} />);
    fireEvent.load(viewerImage());
    fireEvent.click(screen.getByRole("button", { name: "缩小" }));
    expect(screen.getByText("80%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "放大" }));
    expect(screen.getByText("100%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "放大" }));
    expect(screen.getByText("125%")).toBeInTheDocument();
  });

  it("棋盘格开关切换样式并持久化", () => {
    render(<ImageViewer {...props} />);
    const toggle = screen.getByRole("button", { name: "透明棋盘格" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(viewerImage().className).toContain("is-chessboard");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(viewerImage().className).not.toContain("is-chessboard");
    expect(localStorage.getItem("gaze.imageViewer.chessboard")).toBe("false");
  });

  it("加载失败显示错误，重试后恢复", () => {
    render(<ImageViewer {...props} />);
    fireEvent.error(viewerImage());
    expect(screen.getByText("无法显示图片")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(screen.queryByText("无法显示图片")).not.toBeInTheDocument();
    expect(viewerImage()).not.toBeNull();
  });

  it("reloadToken 变化时重新挂载图片", () => {
    const { rerender } = render(<ImageViewer {...props} />);
    const before = viewerImage();
    rerender(<ImageViewer {...props} reloadToken={1} />);
    expect(viewerImage()).not.toBe(before);
  });

  it("高倍缩放时启用像素化渲染", () => {
    render(<ImageViewer {...props} />);
    fireEvent.load(viewerImage());
    const zoomIn = screen.getByRole("button", { name: "放大" });
    for (let i = 0; i < 7; i += 1) fireEvent.click(zoomIn);
    expect(viewerImage().className).toContain("is-pixelated");
  });
});
