import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe } from "jest-axe";
import RdsCompOrgChart, {
  type RdsCompOrgChartNode,
  type RdsCompOrgChartProps,
} from "./rds-comp-org-chart";

jest.mock("./rds-comp-org-chart.scss", () => ({}));

jest.mock("../../raaghu-elements/rds-avatar/rds-avatar", () => ({
  __esModule: true,
  default: ({
    name,
    src,
    alt,
    children,
  }: {
    name?: string;
    src?: string;
    alt?: string;
    children?: React.ReactNode;
  }) => (
    <div
      data-testid="rds-avatar"
      data-name={name}
      data-src={src}
      data-alt={alt}
    >
      {children}
    </div>
  ),
}));

jest.mock("../../raaghu-elements/rds-typography/rds-typography", () => ({
  __esModule: true,
  default: ({
    children,
    className,
  }: {
    children?: React.ReactNode;
    className?: string;
  }) => <p className={className}>{children}</p>,
}));

const sampleTree: RdsCompOrgChartNode = {
  key: "0",
  label: "Amy Elsner",
  data: { name: "Amy Elsner", title: "CEO" },
  children: [
    {
      key: "0-0",
      label: "Asiya Javayant",
      data: { name: "Asiya Javayant", title: "Product Lead" },
      children: [
        {
          key: "0-0-0",
          label: "Anna Fali",
          data: { name: "Anna Fali", title: "UX Designer" },
        },
      ],
    },
    {
      key: "0-1",
      label: "Onyama Limba",
      data: { name: "Onyama Limba", title: "Engineering Lead" },
    },
  ],
};

describe("RdsCompOrgChart", () => {
  const defaultProps: RdsCompOrgChartProps = {
    value: sampleTree,
  };

  describe("Basic Rendering", () => {
    it("renders without crashing", () => {
      const { container } = render(<RdsCompOrgChart {...defaultProps} />);
      expect(
        container.querySelector(".rds-comp-org-chart"),
      ).toBeInTheDocument();
    });

    it("has correct displayName", () => {
      expect(RdsCompOrgChart.displayName).toBe("RdsCompOrgChart");
    });

    it("renders tree container", () => {
      const { container } = render(<RdsCompOrgChart {...defaultProps} />);
      expect(
        container.querySelector(".rds-comp-org-chart__tree"),
      ).toBeInTheDocument();
    });

    it("renders default node content from data", () => {
      render(<RdsCompOrgChart {...defaultProps} />);
      expect(screen.getByText("Amy Elsner")).toBeInTheDocument();
      expect(screen.getByText("Asiya Javayant")).toBeInTheDocument();
      expect(screen.getByText("CEO")).toBeInTheDocument();
    });

    it("shows empty state when value is missing", () => {
      render(<RdsCompOrgChart value={null} />);
      expect(screen.getByText("No organization data")).toBeInTheDocument();
    });
  });

  describe("Collapse", () => {
    it("collapses children when toggle is clicked", () => {
      render(<RdsCompOrgChart {...defaultProps} collapsible />);
      expect(screen.getByText("Anna Fali")).toBeInTheDocument();

      fireEvent.click(screen.getByLabelText("Collapse Asiya Javayant"));
      expect(screen.queryByText("Anna Fali")).not.toBeInTheDocument();
      expect(
        screen.getByLabelText("Expand Asiya Javayant"),
      ).toBeInTheDocument();
    });

    it("calls onCollapsedChange", () => {
      const onCollapsedChange = jest.fn();
      render(
        <RdsCompOrgChart
          {...defaultProps}
          collapsible
          onCollapsedChange={onCollapsedChange}
        />,
      );
      fireEvent.click(screen.getByLabelText("Collapse Amy Elsner"));
      expect(onCollapsedChange).toHaveBeenCalledWith({ "0": true });
    });
  });

  describe("Selection", () => {
    it("selects a single node", () => {
      const onSelectionChange = jest.fn();
      const { container } = render(
        <RdsCompOrgChart
          {...defaultProps}
          selectionMode="single"
          selection={null}
          onSelectionChange={onSelectionChange}
        />,
      );

      const nodes = container.querySelectorAll(
        ".rds-comp-org-chart__node--selectable",
      );
      fireEvent.click(nodes[0]);
      expect(onSelectionChange).toHaveBeenCalled();
      expect(onSelectionChange.mock.calls[0][0].value).toMatchObject({
        key: "0",
      });
    });

    it("toggles multiple selection", () => {
      const onSelectionChange = jest.fn();
      const { container, rerender } = render(
        <RdsCompOrgChart
          {...defaultProps}
          selectionMode="multiple"
          selection={[]}
          onSelectionChange={onSelectionChange}
        />,
      );

      const nodes = container.querySelectorAll(
        ".rds-comp-org-chart__node--selectable",
      );
      fireEvent.click(nodes[0]);
      const first = onSelectionChange.mock.calls[0][0]
        .value as RdsCompOrgChartNode[];
      expect(Array.isArray(first)).toBe(true);
      expect(first[0].key).toBe("0");

      rerender(
        <RdsCompOrgChart
          {...defaultProps}
          selectionMode="multiple"
          selection={first}
          onSelectionChange={onSelectionChange}
        />,
      );
      fireEvent.click(
        container.querySelectorAll(".rds-comp-org-chart__node--selectable")[1],
      );
      const second = onSelectionChange.mock.calls[1][0]
        .value as RdsCompOrgChartNode[];
      expect(second).toHaveLength(2);
    });
  });

  describe("Custom template", () => {
    it("uses nodeTemplate when provided", () => {
      render(
        <RdsCompOrgChart
          value={sampleTree}
          nodeTemplate={(node) => (
            <span data-testid="custom-node">{node.label}</span>
          )}
          collapsible={false}
        />,
      );
      expect(screen.getAllByTestId("custom-node").length).toBeGreaterThan(0);
    });
  });

  describe("Accessibility", () => {
    it("has no serious aXe violations", async () => {
      const { container } = render(<RdsCompOrgChart {...defaultProps} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
