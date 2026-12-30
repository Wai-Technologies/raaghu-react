import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import RdsWatermark from "./rds-watermark";
import "@testing-library/jest-dom";
import { axe } from "jest-axe";

jest.mock("./rds-watermark.scss", () => ({}));
jest.mock("../rds-box/rds-box", () => ({
  __esModule: true,
  default: function MockRdsBox({
    children,
    className,
    ref,
    ...props
  }: React.HTMLAttributes<HTMLDivElement> & {
    children?: React.ReactNode;
    ref?: React.Ref<HTMLDivElement>;
  }) {
    return (
      <div ref={ref} className={className} {...props}>
        {children}
      </div>
    );
  },
}));

HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
  setTransform: jest.fn(),
  scale: jest.fn(),
  clearRect: jest.fn(),
  save: jest.fn(),
  restore: jest.fn(),
  translate: jest.fn(),
  rotate: jest.fn(),
  drawImage: jest.fn(),
  fillText: jest.fn(),
  measureText: jest.fn(() => ({ width: 120 })),
  font: "",
  fillStyle: "",
  globalAlpha: 1,
  textAlign: "left",
  textBaseline: "top",
})) as unknown as typeof HTMLCanvasElement.prototype.getContext;

HTMLCanvasElement.prototype.toDataURL = jest.fn(
  () => "data:image/png;base64,watermark",
);

function MockImage(this: {
  naturalWidth: number;
  naturalHeight: number;
  width: number;
  height: number;
  crossOrigin: string;
  referrerPolicy: string;
  onload: ((ev: Event) => unknown) | null;
  onerror: ((ev: Event) => unknown) | null;
  src: string;
}) {
  this.naturalWidth = 120;
  this.naturalHeight = 32;
  this.width = 120;
  this.height = 32;
  this.crossOrigin = "";
  this.referrerPolicy = "";
  this.onload = null;
  this.onerror = null;
  Object.defineProperty(this, "src", {
    set: () => {
      Promise.resolve().then(() => {
        if (this.onload) {
          this.onload(new Event("load"));
        }
      });
    },
  });
}

Object.defineProperty(global, "Image", {
  writable: true,
  value: MockImage,
});

const renderWithTheme = (component: React.ReactElement) =>
  render(<ThemeProvider theme={createTheme()}>{component}</ThemeProvider>);

describe("RdsWatermark", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render without crashing", async () => {
    const { container } = renderWithTheme(
      <RdsWatermark content="Confidential">
        <span>Page content</span>
      </RdsWatermark>,
    );
    expect(container.querySelector(".rds-watermark")).toBeInTheDocument();
    await waitFor(() => {
      expect(
        container.querySelector("[data-rds-watermark]"),
      ).toBeInTheDocument();
    });
  });

  it("should have correct displayName", () => {
    expect(RdsWatermark.displayName).toBe("RdsWatermark");
  });

  it("should render children under the watermark", async () => {
    renderWithTheme(
      <RdsWatermark content="Raaghu">
        <button type="button">Select me</button>
      </RdsWatermark>,
    );
    expect(
      screen.getByRole("button", { name: "Select me" }),
    ).toBeInTheDocument();
  });

  it("should apply custom className on the root", () => {
    const { container } = renderWithTheme(
      <RdsWatermark content="Raaghu" className="custom-watermark">
        Content
      </RdsWatermark>,
    );
    expect(container.querySelector(".rds-watermark")).toHaveClass(
      "custom-watermark",
    );
  });

  it("should mark the overlay as aria-hidden", async () => {
    const { container } = renderWithTheme(
      <RdsWatermark content="Confidential">Content</RdsWatermark>,
    );
    await waitFor(() => {
      const mark = container.querySelector("[data-rds-watermark]");
      expect(mark).toHaveAttribute("aria-hidden", "true");
    });
  });

  it("should paint a repeating watermark overlay", async () => {
    const { container } = renderWithTheme(
      <RdsWatermark content="Raaghu Design System">Content</RdsWatermark>,
    );
    await waitFor(() => {
      const overlay = container.querySelector(
        ".rds-watermark__overlay",
      ) as HTMLElement;
      expect(overlay).toBeTruthy();
      const mask =
        overlay.style.getPropertyValue("mask-image") ||
        overlay.style.getPropertyValue("-webkit-mask-image");
      expect(mask).toContain("url(");
      expect(overlay).toHaveClass("rds-watermark__overlay--masked");
      expect(
        overlay.style.getPropertyValue("--rds-watermark-ink"),
      ).toContain("var(");
      expect(overlay.style.pointerEvents).toBe("none");
    });
  });

  it("should re-apply the watermark when the overlay is removed", async () => {
    const onRemove = jest.fn();
    const { container } = renderWithTheme(
      <RdsWatermark content="Protected" onRemove={onRemove}>
        Content
      </RdsWatermark>,
    );

    await waitFor(() => {
      expect(
        container.querySelector("[data-rds-watermark]"),
      ).toBeInTheDocument();
    });

    const overlay = container.querySelector("[data-rds-watermark]");
    overlay?.parentElement?.removeChild(overlay as Node);

    await waitFor(() => {
      expect(onRemove).toHaveBeenCalled();
      expect(
        container.querySelector("[data-rds-watermark]"),
      ).toBeInTheDocument();
    });
  });

  it("should accept multi-line content as an array", async () => {
    const { container } = renderWithTheme(
      <RdsWatermark content={["Raaghu Design System", "Internal Only"]}>
        Content
      </RdsWatermark>,
    );
    await waitFor(() => {
      expect(
        container.querySelector("[data-rds-watermark]"),
      ).toBeInTheDocument();
    });
  });

  it("should accept an image watermark source", async () => {
    const { container } = renderWithTheme(
      <RdsWatermark
        image="https://example.com/logo.png"
        width={120}
        height={32}
        opacity={0.4}
      >
        Content
      </RdsWatermark>,
    );
    await waitFor(() => {
      expect(
        container.querySelector("[data-rds-watermark]"),
      ).toBeInTheDocument();
    });
  });

  it("should not set crossOrigin when loading a cross-origin image", async () => {
    const instances: { crossOrigin: string }[] = [];
    class TrackingImage {
      crossOrigin = "";
      referrerPolicy = "";
      naturalWidth = 120;
      naturalHeight = 32;
      width = 120;
      height = 32;
      onload: ((ev: Event) => unknown) | null = null;
      onerror: ((ev: Event) => unknown) | null = null;
      constructor() {
        instances.push(this);
      }
      set src(_value: string) {
        Promise.resolve().then(() => {
          this.onload?.(new Event("load"));
        });
      }
    }
    const OriginalImage = global.Image;
    global.Image = TrackingImage as unknown as typeof Image;

    try {
      renderWithTheme(
        <RdsWatermark image="https://example.com/logo.png">Content</RdsWatermark>,
      );
      await waitFor(() => {
        expect(instances.length).toBeGreaterThan(0);
      });
      expect(instances.every((img) => img.crossOrigin !== "anonymous")).toBe(true);
    } finally {
      global.Image = OriginalImage;
    }
  });

  it("should render multiple lines when content contains newline characters", async () => {
    const fillText = jest.fn();
    const getContext = HTMLCanvasElement.prototype.getContext;
    const createContext = getContext as unknown as () => object;
    HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
      ...createContext(),
      fillText,
    })) as unknown as typeof getContext;

    try {
      renderWithTheme(
        <RdsWatermark content={"Line one\nLine two"}>Content</RdsWatermark>,
      );
      await waitFor(() => {
        const drawn = fillText.mock.calls.map(([text]) => text);
        expect(drawn).toEqual(expect.arrayContaining(["Line one", "Line two"]));
      });
    } finally {
      HTMLCanvasElement.prototype.getContext = getContext;
    }
  });

  it("should forward a ref to the root element", () => {
    const ref = React.createRef<HTMLDivElement>();
    renderWithTheme(
      <RdsWatermark content="Raaghu" ref={ref}>
        Content
      </RdsWatermark>,
    );
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toHaveClass("rds-watermark");
  });

  it("has no axe accessibility violations", async () => {
    const { container } = renderWithTheme(
      <RdsWatermark content="Confidential">
        <p>Readable content under watermark</p>
      </RdsWatermark>,
    );
    await waitFor(() => {
      expect(
        container.querySelector("[data-rds-watermark]"),
      ).toBeInTheDocument();
    });
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
