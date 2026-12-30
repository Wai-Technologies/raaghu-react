import React from "react";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe } from "jest-axe";
import RdsCompBar3dChart from "./rds-comp-chart-bar-3d";

jest.mock("chart.js", () => {
  const MockChart = jest.fn().mockImplementation((ctx, config) => ({
    ctx,
    config,
    canvas: ctx.canvas,
    data: config.data,
    destroy: jest.fn(),
    update: jest.fn(),
  }));
  return {
    Chart: Object.assign(MockChart, { register: jest.fn(), getChart: jest.fn() }),
    BarElement: class BarElement {
      getProps() {
        return this;
      }
    },
  };
});

const { Chart: MockChart, BarElement: MockBar } = jest.requireMock("chart.js");

const defaultProps = {
  id: "bar-3d-1",
  data: {
    labels: ["Africa", "Asia"],
    datasets: [{ label: "Year 1990", data: [632, 3202], backgroundColor: "var(--rds-chart-series-1)" }],
  },
  options: { indexAxis: "y" as const },
};

const lastConfig = () => MockChart.mock.calls[MockChart.mock.calls.length - 1][1];

beforeEach(() => {
  MockChart.mockClear();
  jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation(function (this: HTMLCanvasElement) {
      return { canvas: this } as unknown as CanvasRenderingContext2D;
    });
});

afterEach(() => jest.restoreAllMocks());

function drawScene(options3d: object, color: unknown = "#3366cc", horizontal = true) {
  render(<RdsCompBar3dChart {...defaultProps} options3d={options3d} />);
  const plugin = lastConfig().plugins[0];
  const ctx: any = {
    fillStyle: "",
    save: jest.fn(),
    restore: jest.fn(),
    beginPath: jest.fn(),
    addColorStop: jest.fn(),
    createLinearGradient: jest.fn(() => ({ addColorStop: ctx.addColorStop })),
    fill: jest.fn(),
    roundRect: jest.fn(),
  };
  const bar = Object.assign(new MockBar(), {
    x: 100,
    y: 50,
    base: 10,
    width: 16,
    height: 16,
    horizontal,
    borderSkipped: { left: true },
    options: { backgroundColor: color, borderRadius: 8 },
    draw: jest.fn(),
  });
  const other = Object.assign(new MockBar(), { ...bar, y: 90 });
  const chart = {
    ctx,
    data: { datasets: [{ data: [10, 20, null] }] },
    getDatasetMeta: () => ({ hidden: false, data: [bar, other, new MockBar()] }),
  };
  const drawn = plugin.beforeDatasetDraw();
  plugin.afterDatasetsDraw(chart);
  return { ctx, bar, drawn };
}

describe("RdsCompBar3dChart", () => {
  it("renders on top of the bar chart with a 3D plugin", () => {
    const { container } = render(<RdsCompBar3dChart {...defaultProps} layout="historic" plugins={[{ id: "extra" }]} />);
    const root = container.querySelector(".rds-comp-chart-bar-3d");
    expect(root).toHaveClass("rds-comp-chart-bar", "rds-comp-chart-bar--historic");
    expect(container.querySelector("canvas")).toHaveAttribute("aria-label", "3D bar chart");
    expect(RdsCompBar3dChart.displayName).toBe("RdsCompBar3dChart");
    expect(lastConfig().plugins.map((p: { id: string }) => p.id)).toEqual(["rdsBar3d", "extra"]);
    expect(lastConfig().options.indexAxis).toBe("y");
  });

  it("shades each bar while keeping its rounded shape", () => {
    const { ctx, drawn } = drawScene({ depth: 10, alpha: 0 });
    expect(drawn).toBe(false);
    expect(ctx.roundRect).toHaveBeenCalledWith(10, 42, 90, 16, [0, 8, 8, 0]);
    expect(ctx.createLinearGradient).toHaveBeenCalledWith(0, 42, 0, 58);
  });

  it("extrudes and shades further as depth grows", () => {
    const mid = drawScene({ depth: 16 }).ctx;
    const high = drawScene({ depth: 24 }).ctx;
    expect(high.roundRect).toHaveBeenCalledWith(18, 34, 90, 16, [0, 8, 8, 0]);
    expect(mid.roundRect).not.toHaveBeenCalledWith(18, 34, 90, 16, [0, 8, 8, 0]);
    expect(high.addColorStop.mock.calls[1][1]).not.toBe(mid.addColorStop.mock.calls[1][1]);
    expect(drawScene({ depth: 0 }).ctx.roundRect).toHaveBeenCalledTimes(2);
  });

  it("supports vertical bars and translucent colours", () => {
    const { ctx } = drawScene({ depth: 10, alpha: 90 }, "rgba(10, 20, 30, 0.5)", false);
    expect(ctx.roundRect).toHaveBeenCalledWith(92, 10, 16, 40, [0, 8, 8, 0]);
    expect(ctx.createLinearGradient).toHaveBeenCalledWith(92, 0, 108, 0);
    expect(ctx.addColorStop.mock.calls[0][1]).toContain("0.5)");
  });

  it("falls back to the flat bar for non-colour fills", () => {
    const { bar } = drawScene({}, {});
    expect(bar.draw).toHaveBeenCalled();
  });

  it("keeps the flat chart when 3D is disabled", () => {
    const { ctx, drawn } = drawScene({ enabled: false });
    expect(drawn).toBeUndefined();
    expect(ctx.roundRect).not.toHaveBeenCalled();
  });

  it("forwards className and ref to the root", () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = render(<RdsCompBar3dChart {...defaultProps} className="extra" ref={ref} />);
    const root = container.querySelector(".rds-comp-chart-bar-3d");
    expect(root).toHaveClass("extra");
    expect(ref.current).toBe(root);
  });

  it("has no axe violations", async () => {
    const { container } = render(<RdsCompBar3dChart {...defaultProps} description="Population by region" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
