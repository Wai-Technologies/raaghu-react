import type { Chart, ChartType, TooltipModel } from "chart.js";
import { getCSSVar } from "../chart-utils";

const TOOLTIP_CLASS = "rds-comp-chart-bar__hover-tooltip";

/** Options for {@link createBarChartExternalTooltip}. */
export interface BarChartExternalTooltipOptions {
  /**
   * Appended after the formatted numeric value (e.g. `" million"`).
   * @default undefined
   */
  valueSuffix?: string;
  /**
   * Formats the raw chart value before the suffix is applied.
   * @default locale string with grouping
   */
  formatValue?: (value: number) => string;
}

type TooltipContext<TType extends ChartType = ChartType> = {
  chart: Chart<TType>;
  tooltip: TooltipModel<TType>;
};

function defaultFormatValue(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString("en-US") : String(value);
}

function resolveAccentColor(
  backgroundColor: unknown,
  dataIndex: number,
): string {
  if (typeof backgroundColor === "string" && backgroundColor) {
    return backgroundColor;
  }
  if (Array.isArray(backgroundColor) && backgroundColor.length > 0) {
    const entry = backgroundColor[dataIndex] ?? backgroundColor[0];
    if (typeof entry === "string" && entry) return entry;
  }
  return (
    getCSSVar("--rds-primary-main") ||
    getCSSVar("--rds-color-primary") ||
    getCSSVar("--rds-chart-series-1")
  );
}

function getOrCreateTooltipEl(chart: Chart): HTMLDivElement {
  const parent = chart.canvas.parentNode as HTMLElement | null;
  let el = parent?.querySelector(`.${TOOLTIP_CLASS}`) as HTMLDivElement | null;
  if (!el) {
    el = document.createElement("div");
    // Chart.js mounts this outside React — mirror RdsBox root class.
    el.className = `rds-box ${TOOLTIP_CLASS}`;
    el.setAttribute("role", "tooltip");
    el.style.position = "absolute";
    el.style.pointerEvents = "none";
    el.innerHTML = `
      <span class="rds-comp-chart-bar__hover-tooltip-accent"></span>
      <div class="rds-box rds-comp-chart-bar__hover-tooltip-body">
        <div class="rds-box rds-comp-chart-bar__hover-tooltip-header"></div>
        <div class="rds-box rds-comp-chart-bar__hover-tooltip-rows"></div>
      </div>
    `;
    const accent = el.querySelector(
      ".rds-comp-chart-bar__hover-tooltip-accent",
    ) as HTMLElement | null;
    if (accent) {
      accent.style.position = "absolute";
    }
    const rows = el.querySelector(
      ".rds-comp-chart-bar__hover-tooltip-rows",
    ) as HTMLElement | null;
    if (rows) {
      rows.style.display = "flex";
      rows.style.flexDirection = "column";
    }
    parent?.appendChild(el);
  }
  return el;
}

function clampTooltipPosition(
  el: HTMLDivElement,
  parent: HTMLElement,
  left: number,
  top: number,
): { left: number; top: number } {
  const pad = 8;
  const maxLeft = Math.max(pad, parent.clientWidth - el.offsetWidth - pad);
  const maxTop = Math.max(pad, parent.clientHeight - el.offsetHeight - pad);
  return {
    left: Math.min(Math.max(left, pad), maxLeft),
    top: Math.min(Math.max(top, pad), maxTop),
  };
}

/**
 * Chart.js `plugins.tooltip.external` handler: HTML accent tooltip for bar charts.
 */
export function createBarChartExternalTooltip(
  options: BarChartExternalTooltipOptions = {},
): (context: TooltipContext) => void {
  const formatValue = options.formatValue ?? defaultFormatValue;
  const valueSuffix = options.valueSuffix ?? "";

  return (context: TooltipContext) => {
    const { chart, tooltip } = context;
    const el = getOrCreateTooltipEl(chart);
    const parent = chart.canvas.parentNode as HTMLElement | null;

    if (tooltip.opacity === 0 || !tooltip.dataPoints?.length) {
      el.style.opacity = "0";
      return;
    }

    const header = el.querySelector(
      ".rds-comp-chart-bar__hover-tooltip-header",
    ) as HTMLElement | null;
    const rows = el.querySelector(
      ".rds-comp-chart-bar__hover-tooltip-rows",
    ) as HTMLElement | null;
    const accent = el.querySelector(
      ".rds-comp-chart-bar__hover-tooltip-accent",
    ) as HTMLElement | null;

    const first = tooltip.dataPoints[0];
    if (header) {
      if (chart.options.indexAxis === "y") {
        header.textContent = String(
          chart.data.labels?.[first.dataIndex] ?? first.label ?? "",
        );
      } else {
        header.textContent = String(first.label ?? "");
      }
    }

    if (rows) {
      rows.replaceChildren();
      tooltip.dataPoints.forEach((point) => {
        const row = document.createElement("div");
        row.className = "rds-box rds-comp-chart-bar__hover-tooltip-row";
        row.style.display = "flex";
        row.style.flexWrap = "wrap";
        row.style.alignItems = "baseline";

        const series = document.createElement("span");
        series.className = "rds-comp-chart-bar__hover-tooltip-series";
        series.textContent = point.dataset.label ?? "";

        const valueEl = document.createElement("span");
        valueEl.className = "rds-comp-chart-bar__hover-tooltip-value";
        valueEl.style.color = getCSSVar("--rds-tooltip-color") || "";
        const raw =
          chart.options.indexAxis === "y"
            ? Number(point.parsed.x)
            : Number(point.parsed.y);
        valueEl.textContent = `${formatValue(raw)}${valueSuffix}`;

        row.append(series, valueEl);
        rows.appendChild(row);
      });
    }

    if (accent) {
      accent.style.backgroundColor = resolveAccentColor(
        first.dataset.backgroundColor,
        first.dataIndex,
      );
    }

    const { offsetLeft, offsetTop } = chart.canvas;
    const left = offsetLeft + tooltip.caretX;
    const top = offsetTop + tooltip.caretY;
    el.style.opacity = "1";
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;

    if (parent) {
      const clamped = clampTooltipPosition(el, parent, left, top);
      el.style.left = `${clamped.left}px`;
      el.style.top = `${clamped.top}px`;
    }
  };
}
