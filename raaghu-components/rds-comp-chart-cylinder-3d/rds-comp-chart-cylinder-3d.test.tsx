import React from "react";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe } from "jest-axe";
import RdsCompCylinder3dChart from "./rds-comp-chart-cylinder-3d";
import {
  applyCylinderMobileLayout,
  createProjector,
} from "./chart-cylinder-3d-plugin";

jest.mock("./rds-comp-chart-cylinder-3d.scss", () => ({}));

jest.mock("chart.js", () => {
  const MockChart = jest.fn().mockImplementation((ctx, config) => ({
    ctx,
    config,
    canvas: {
      style: {
        height: "",
        width: "",
        display: "",
        maxWidth: "",
      },
      parentElement: {
        classList: { contains: () => true },
        style: { height: "", width: "" },
      },
    },
    data: config?.data,
    destroy: jest.fn(),
    update: jest.fn(),
    resize: jest.fn(),
    width: 400,
    height: 400,
  }));
  return {
    Chart: Object.assign(MockChart, { register: jest.fn(), getChart: jest.fn() }),
    BarElement: class BarElement {},
  };
});

const defaultProps = {
  id: "cylinder-3d-1",
  data: {
    labels: ["0-9", "10-19", "20-29"],
    datasets: [
      {
        label: "Cases",
        data: [10, 20, 15],
        backgroundColor: [
          "var(--rds-chart-series-1)",
          "var(--rds-chart-series-2)",
          "var(--rds-chart-series-3)",
        ],
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  },
};

describe("RdsCompCylinder3dChart", () => {
  describe("Basic Rendering", () => {
    it("renders without crashing", () => {
      const { container } = render(<RdsCompCylinder3dChart {...defaultProps} />);
      expect(container).toBeInTheDocument();
    });

    it("has the correct display name", () => {
      expect(RdsCompCylinder3dChart.displayName).toBe("RdsCompCylinder3dChart");
    });

    it("renders a canvas with id and test id", () => {
      const { container } = render(<RdsCompCylinder3dChart {...defaultProps} />);
      const canvas = container.querySelector("canvas");
      expect(canvas).toBeInTheDocument();
      expect(canvas).toHaveAttribute("id", "cylinder-3d-1");
      expect(container.querySelector('[data-testid="cylinder-3d-1"]')).toBeInTheDocument();
    });

    it("applies the root BEM class", () => {
      const { container } = render(<RdsCompCylinder3dChart {...defaultProps} />);
      expect(container.querySelector(".rds-comp-chart-cylinder-3d")).toBeInTheDocument();
      expect(container.querySelector(".rds-comp-chart-cylinder-3d__plot")).toBeInTheDocument();
    });
  });

  describe("Props", () => {
    it("forwards className and ref to the root", () => {
      const ref = React.createRef<HTMLDivElement>();
      const { container } = render(
        <RdsCompCylinder3dChart
          {...defaultProps}
          className="extra-cylinder"
          ref={ref}
          data-demo="yes"
        />,
      );
      const root = container.querySelector(".rds-comp-chart-cylinder-3d");
      expect(root).toHaveClass("extra-cylinder");
      expect(root).toHaveAttribute("data-demo", "yes");
      expect(ref.current).toBe(root);
    });

    it("accepts options3d without crashing", () => {
      const { container } = render(
        <RdsCompCylinder3dChart
          {...defaultProps}
          options3d={{ alpha: 20, beta: 10, depth: 40, viewDistance: 30 }}
        />,
      );
      expect(container.querySelector("canvas")).toBeInTheDocument();
    });

    it("unmounts cleanly", () => {
      const { unmount } = render(<RdsCompCylinder3dChart {...defaultProps} />);
      expect(() => unmount()).not.toThrow();
    });
  });

  describe("Accessibility", () => {
    it("sets an accessible name on the canvas", () => {
      const { container } = render(
        <RdsCompCylinder3dChart {...defaultProps} ariaLabel="COVID cases by age" />,
      );
      expect(container.querySelector("canvas")).toHaveAttribute(
        "aria-label",
        "COVID cases by age",
      );
    });

    it("has no axe violations", async () => {
      const { container } = render(
        <RdsCompCylinder3dChart
          {...defaultProps}
          ariaLabel="Cylinder chart"
          description="Cases by age group"
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("Projector", () => {
    it("returns a project function and ellipse ratio", () => {
      const area = { left: 40, right: 360, top: 20, bottom: 280, width: 320, height: 260 };
      const desktop = createProjector(15, 15, 50, 25, area, false);
      const mobile = createProjector(15, 15, 50, 25, area, true);
      expect(typeof desktop.project).toBe("function");
      expect(desktop.ellipseRatio).toBeGreaterThan(0);
      expect(mobile.ellipseRatio).toBeGreaterThan(0);
      const origin = desktop.project(0.5, 0.5, 0.5);
      expect(Number.isFinite(origin.x)).toBe(true);
      expect(Number.isFinite(origin.y)).toBe(true);
    });
  });

  describe("Mobile layout", () => {
    const makeChart = (width: number, padding: unknown) => {
      const chart = {
        canvas: { clientWidth: width },
        width,
        options: {
          layout: { padding },
          scales: {
            x: { title: { display: true, color: "var(--rds-text-secondary)" } },
            y: {
              title: { display: true, color: "var(--rds-text-secondary)" },
              ticks: { maxTicksLimit: 8 },
            },
          },
        },
      };
      return chart as never;
    };

    it("applies mobile padding and restores desktop padding on resize", () => {
      const desktopPadding = { top: 72, right: 44, bottom: 44, left: 44 };
      const chart = makeChart(360, desktopPadding);

      expect(applyCylinderMobileLayout(chart)).toBe(true);
      expect(chart.options.layout?.padding).toEqual({
        top: 16,
        right: 8,
        bottom: 20,
        left: 4,
      });
      expect(chart.options.scales?.y?.ticks?.maxTicksLimit).toBe(5);
      expect(chart.options.scales?.x?.title?.color).toBe("transparent");
      expect(chart.options.scales?.y?.title?.color).toBe("transparent");

      (chart.canvas as { clientWidth: number }).clientWidth = 800;
      (chart as { width: number }).width = 800;
      expect(applyCylinderMobileLayout(chart)).toBe(true);
      expect(chart.options.layout?.padding).toEqual(desktopPadding);
      expect(chart.options.scales?.y?.ticks?.maxTicksLimit).toBe(8);
    });
  });
});
