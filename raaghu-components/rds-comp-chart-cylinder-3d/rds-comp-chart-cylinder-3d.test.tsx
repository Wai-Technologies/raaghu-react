import React from "react";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe } from "jest-axe";
import RdsCompCylinder3dChart from "./rds-comp-chart-cylinder-3d";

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
  labels: ["0-9", "10-19", "20-29"],
  dataSets: [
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

    it("prefers data over deprecated labels/dataSets", () => {
      const { container } = render(
        <RdsCompCylinder3dChart
          id="cylinder-data"
          options={defaultProps.options}
          data={{
            labels: ["A", "B"],
            datasets: [{ label: "S", data: [1, 2] }],
          }}
          labels={["ignored"]}
          dataSets={[{ label: "ignored", data: [9] }]}
        />,
      );
      expect(container.querySelector("canvas")).toBeInTheDocument();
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
});
