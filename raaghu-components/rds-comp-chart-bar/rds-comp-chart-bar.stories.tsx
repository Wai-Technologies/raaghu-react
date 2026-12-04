import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Chart, ChartEvent, Plugin } from "chart.js";
import { expect } from "storybook/test";
import { extendedBreakpointTokens } from "../../raaghu-react-themes/tokens/design-tokens";
import { isDarkMode } from "../../raaghu-react-themes/src/provider/theme-utils";
import {
  CHART_NAMED_VARS,
  CHART_SERIES_VARS,
  chartTextColor,
  getCSSVar,
} from "../chart-utils";
import RdsCompBarChart from "./rds-comp-chart-bar";
import "./rds-comp-chart-bar.scss";

/** Highcharts demo colors: blue, purple, green. */
const HISTORIC_SOLID = [
  CHART_NAMED_VARS.blueBright,
  CHART_NAMED_VARS.purple,
  CHART_SERIES_VARS[6],
] as const;

/**
 * Highcharts-like candle size + gaps:
 * ~15–16px thick, small gap between bars, larger gap between regions.
 */
const HISTORIC_BAR_THICKNESS = 16;
const HISTORIC_CATEGORY_PERCENTAGE = 0.72;
const HISTORIC_BAR_PERCENTAGE = 0.7;

/** Highcharts-like inactive series opacity. */
const INACTIVE_OPACITY = 0.35;

/** Match `--rds-breakpoint` / `extendedBreakpointTokens.sm`. */
const HISTORIC_MOBILE_MAX_WIDTH = Number.parseInt(
  extendedBreakpointTokens.sm,
  10,
);

type HistoricHoverPoint = { datasetIndex: number; index: number };

type HistoricChart = Chart<"bar"> & {
  $rdsActiveSeries?: number | null;
  $rdsHoverPoint?: HistoricHoverPoint | null;
  $rdsHistoricMobile?: boolean;
};

/** Chart.js stores these at runtime; they are missing from `LegendElement` typings. */
type LegendHitBox = { left: number; top: number; width: number; height: number };
type LegendWithHitBoxes = NonNullable<Chart<"bar">["legend"]> & {
  legendHitBoxes?: LegendHitBox[];
};

/** `getElementsAtEventForMode` is typed for DOM `Event`; plugins receive `ChartEvent`. */
function asDomEvent(event: ChartEvent): Event {
  return (event.native ?? event) as Event;
}

function resolveCssColor(input: string): string {
  if (!input.includes("var(")) return input;
  const match = input.match(/var\((--[\w-]+)\)/);
  return match ? getCSSVar(match[1], input) || input : input;
}

function colorWithAlpha(input: string, alpha: number): string {
  const resolved = resolveCssColor(input);
  const hex = /^#([0-9a-f]{6})$/i.exec(resolved);
  if (hex) {
    const n = Number.parseInt(hex[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  const rgb = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/i.exec(resolved);
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`;
  return resolved;
}

function formatMillions(value: number): string {
  return `${value.toLocaleString("en-US")} million`;
}

/** Hit-test Chart.js canvas legend items (Year 1990 / 2000 / 2021). */
function legendSeriesAtEvent(
  chart: Chart<"bar">,
  event: ChartEvent | undefined,
): number | null {
  const legend = chart.legend as LegendWithHitBoxes | undefined;
  if (!legend?.legendHitBoxes?.length || event?.x == null || event?.y == null) {
    return null;
  }
  const { x, y } = event;
  const ctx = chart.ctx;
  ctx.save();
  ctx.font = `${getCSSVar("--rds-font-size-sm") || "0.875rem"} ${
    getCSSVar("--rds-font-family-base") || "sans-serif"
  }`;

  for (let i = 0; i < legend.legendHitBoxes.length; i += 1) {
    const box = legend.legendHitBoxes[i];
    const label = legend.legendItems?.[i]?.text ?? "";
    // Hit boxes are often just the swatch — extend to cover the year label text.
    const textWidth = label ? ctx.measureText(label).width : 0;
    const pad = 4;
    const right = box.left + box.width + textWidth + 12;
    if (
      x >= box.left - pad &&
      x <= right + pad &&
      y >= box.top - pad &&
      y <= box.top + box.height + pad
    ) {
      ctx.restore();
      return legend.legendItems?.[i]?.datasetIndex ?? i;
    }
  }
  ctx.restore();
  return null;
}

/** True when the pointer is in the right-side legend column (not the plot). */
function isOverLegendArea(
  chart: Chart<"bar">,
  event: ChartEvent | undefined,
): boolean {
  const legend = chart.legend;
  if (!legend || event?.x == null || event?.y == null) return false;
  const { left, top, width, height } = legend;
  return (
    event.x >= left &&
    event.x <= left + width &&
    event.y >= top &&
    event.y <= top + height
  );
}

/**
 * Hit-test any of the 12 bars (candles). Prefer exact hit, then nearest in the row.
 */
function barUnderPointer(
  chart: Chart<"bar">,
  event: ChartEvent | undefined,
): HistoricHoverPoint | null {
  if (!event || event.type === "mouseout") return null;
  if (legendSeriesAtEvent(chart, event) != null) return null;
  if (isOverLegendArea(chart, event)) return null;

  const domEvent = asDomEvent(event);
  const exact = chart.getElementsAtEventForMode(
    domEvent,
    "nearest",
    { axis: "xy", intersect: true },
    false,
  );
  const near =
    exact[0] ??
    chart.getElementsAtEventForMode(
      domEvent,
      "nearest",
      { axis: "y", intersect: false },
      false,
    )[0];
  if (!near) return null;
  return { datasetIndex: near.datasetIndex, index: near.index };
}

/**
 * Resolve which year series the pointer is on (legend or any bar).
 */
function seriesUnderPointer(
  chart: Chart<"bar">,
  event: ChartEvent | undefined,
): number | null {
  if (!event || event.type === "mouseout") return null;

  const fromLegend = legendSeriesAtEvent(chart, event);
  if (fromLegend != null) return fromLegend;
  if (isOverLegendArea(chart, event)) return null;

  return barUnderPointer(chart, event)?.datasetIndex ?? null;
}

function showHistoricTooltip(
  chart: HistoricChart,
  point: HistoricHoverPoint | null,
): void {
  const el = getOrCreateHistoricTooltip(chart);
  const parent = chart.canvas.parentNode as HTMLElement | null;
  if (!point) {
    el.style.opacity = "0";
    return;
  }

  const dataset = chart.data.datasets[point.datasetIndex];
  const meta = chart.getDatasetMeta(point.datasetIndex);
  const element = meta.data[point.index];
  if (!dataset || !element) {
    el.style.opacity = "0";
    return;
  }

  const region = String(chart.data.labels?.[point.index] ?? "");
  const yearLabel = dataset.label ?? "";
  const raw = dataset.data[point.index];
  const value = typeof raw === "number" ? raw : Number(raw);
  // Always use solid series colour for the accent (not the faded hover fill).
  const seriesColor = resolveCssColor(
    HISTORIC_SOLID[point.datasetIndex] ?? HISTORIC_SOLID[0],
  );

  const accent = el.querySelector(
    ".rds-comp-chart-bar__hover-tooltip-accent",
  ) as HTMLElement | null;
  const header = el.querySelector(
    ".rds-comp-chart-bar__hover-tooltip-header",
  ) as HTMLElement | null;
  const seriesEl = el.querySelector(
    ".rds-comp-chart-bar__hover-tooltip-series",
  ) as HTMLElement | null;
  const valueEl = el.querySelector(
    ".rds-comp-chart-bar__hover-tooltip-value",
  ) as HTMLElement | null;

  if (accent) accent.style.backgroundColor = seriesColor;
  if (header) header.textContent = region;
  if (seriesEl) seriesEl.textContent = yearLabel;
  if (valueEl) {
    valueEl.textContent = formatMillions(value);
    // Force contrast: inherit chart text can stay near-white in dark mode.
    valueEl.style.color = getCSSVar("--rds-tooltip-color") || "";
  }

  const pos = element.tooltipPosition(true);
  const { offsetLeft, offsetTop } = chart.canvas;
  // Sit to the right of the bar tip so the left arrow points at the candle.
  const arrowGap = 12;
  let left = offsetLeft + (pos.x ?? 0) + arrowGap;
  let top = offsetTop + (pos.y ?? 0) - el.offsetHeight / 2;
  el.style.opacity = "1";
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;

  if (parent) {
    const pad = 8;
    const maxLeft = Math.max(pad, parent.clientWidth - el.offsetWidth - pad);
    const maxTop = Math.max(pad, parent.clientHeight - el.offsetHeight - pad);
    left = Math.min(Math.max(left, pad), maxLeft);
    top = Math.min(Math.max(top, pad), maxTop);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }
}

/**
 * Keep the hovered year solid on all 4 region rows; fade the other years.
 * Sets background + hoverBackground to the same colour so Chart.js does not
 * lighten a single bar (which made Asia/2021 look like a missing colour).
 */
function applyHistoricSeriesHighlight(
  chart: HistoricChart,
  series: number | null,
): void {
  if (chart.$rdsActiveSeries === series) return;
  chart.$rdsActiveSeries = series;

  chart.data.datasets.forEach((dataset, datasetIndex) => {
    const solid = resolveCssColor(HISTORIC_SOLID[datasetIndex] ?? HISTORIC_SOLID[0]);
    const fill =
      series === null || datasetIndex === series
        ? solid
        : colorWithAlpha(solid, INACTIVE_OPACITY);
    // Per-point arrays force every bar in the series to refresh the same colour.
    const fills = dataset.data.map(() => fill);
    dataset.backgroundColor = fills;
    dataset.hoverBackgroundColor = fills;
    dataset.borderColor = fills;
    dataset.hoverBorderColor = fills;
  });

  chart.update("none");
}

/**
 * Hover any bar (candle) or legend year:
 * - that year stays solid on all 4 regions; other years fade
 * - accent tooltip shows category + year + value (e.g. Asia / Year 2021 / 4,695 million)
 */
const historicSeriesHover: Plugin<"bar"> = {
  id: "rdsHistoricSeriesHover",
  afterEvent(chart, args) {
    if (args.replay) return;
    const eventType = args.event?.type;
    if (eventType !== "mousemove" && eventType !== "mouseout") return;

    const historic = chart as HistoricChart;
    const point = barUnderPointer(chart, args.event);
    const series = seriesUnderPointer(chart, args.event);
    const overLegend = legendSeriesAtEvent(chart, args.event) != null;

    chart.canvas.style.cursor = series != null || overLegend ? "pointer" : "";
    applyHistoricSeriesHighlight(historic, series);
    // Always refresh tooltip after colour update so every candle shows the card.
    historic.$rdsHoverPoint = point;
    showHistoricTooltip(historic, point);
  },
};

/**
 * Mobile: legend below (full year labels, no title overlap), tighter padding
 * and title; desktop keeps legend on the right.
 *
 * Always re-sync options — React/useChart may reset legend.position to "right"
 * from story args; an early-return on `$rdsHistoricMobile` left it overlapping
 * the title on narrow viewports.
 */
function applyHistoricMobileLayout(chart: HistoricChart): boolean {
  const mobile = chart.width > 0 && chart.width < HISTORIC_MOBILE_MAX_WIDTH;
  const legend = chart.options.plugins?.legend;
  const desiredLegendPosition = mobile ? "bottom" : "right";
  const needsUpdate =
    chart.$rdsHistoricMobile !== mobile ||
    legend?.position !== desiredLegendPosition;

  chart.$rdsHistoricMobile = mobile;

  const title = chart.options.plugins?.title;
  const subtitle = chart.options.plugins?.subtitle;
  const layout = chart.options.layout;
  const xScale = chart.options.scales?.x;

  // Dark mode: prefer near-white so Year 1990/2000/2021 stay readable on dark canvas.
  const legendTextColor = isDarkMode()
    ? getCSSVar("--rds-neutral-0") ||
      getCSSVar("--rds-color-white") ||
      chartTextColor()
    : chartTextColor();

  if (legend) {
    legend.display = true;
    legend.position = desiredLegendPosition;
    legend.align = mobile ? "center" : "start";
    legend.fullSize = true;
    // Plain object only — spreading Chart.js option proxies breaks scriptable resolve
    // (`name.startsWith is not a function`).
    legend.labels = {
      padding: mobile ? 12 : 16,
      boxWidth: 10,
      boxHeight: 10,
      usePointStyle: true,
      pointStyle: "circle",
      font: { size: mobile ? 11 : 12 },
      color: legendTextColor,
    };
  }

  if (title) {
    title.color = legendTextColor;
    title.font = { size: mobile ? 13 : 16 };
    title.padding = mobile ? { top: 6, bottom: 4 } : { top: 8, bottom: 4 };
  }

  if (subtitle) {
    subtitle.display = true;
    subtitle.padding = mobile ? { bottom: 10 } : { bottom: 16 };
    subtitle.color =
      getCSSVar("--rds-text-secondary") || legendTextColor;
  }

  if (layout) {
    layout.padding = mobile
      ? { top: 4, right: 40, bottom: 4, left: 4 }
      : { right: 56, top: 8, bottom: 8, left: 8 };
  }

  const barOpts = chart.options.datasets?.bar;
  if (barOpts) {
    barOpts.maxBarThickness = HISTORIC_BAR_THICKNESS;
    barOpts.categoryPercentage = mobile
      ? HISTORIC_CATEGORY_PERCENTAGE - 0.06
      : HISTORIC_CATEGORY_PERCENTAGE;
    barOpts.barPercentage = mobile
      ? HISTORIC_BAR_PERCENTAGE - 0.05
      : HISTORIC_BAR_PERCENTAGE;
    barOpts.barThickness = undefined;
  }

  if (xScale && typeof xScale === "object") {
    xScale.ticks = {
      autoSkip: true,
      maxTicksLimit: mobile ? 3 : 11,
      font: { size: mobile ? 10 : 12 },
      color: legendTextColor,
      ...(mobile
        ? {
            callback: (value: string | number) =>
              typeof value === "number" ? String(value) : value,
          }
        : {}),
    };
    if (xScale.title) {
      xScale.title.display = !mobile;
      xScale.title.align = mobile ? "center" : "end";
      xScale.title.font = { size: mobile ? 11 : 12 };
      xScale.title.color = legendTextColor;
    }
  }

  const yScale = chart.options.scales?.y;
  if (yScale && typeof yScale === "object") {
    if (!yScale.ticks) yScale.ticks = {};
    yScale.ticks.color = legendTextColor;
  }

  return needsUpdate;
}

const historicMobileLayout: Plugin<"bar"> = {
  id: "rdsHistoricMobileLayout",
  // beforeUpdate runs before boxes are measured — legend position sticks.
  beforeUpdate(chart) {
    applyHistoricMobileLayout(chart as HistoricChart);
  },
  resize(chart) {
    if (applyHistoricMobileLayout(chart as HistoricChart)) {
      chart.update("none");
    }
  },
};

const historicBarValueLabels: Plugin<"bar"> = {
  id: "rdsHistoricBarValueLabels",
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const historic = chart as HistoricChart;
    const mobile = historic.$rdsHistoricMobile === true;
    const hoveredSeries = historic.$rdsActiveSeries ?? null;
    const primary =
      getCSSVar("--rds-text-primary") ||
      getCSSVar("--rds-color-text-primary") ||
      getCSSVar("--rds-neutral-900");
    const muted =
      getCSSVar("--rds-text-secondary") ||
      getCSSVar("--rds-color-text-secondary") ||
      primary;
    const weightActive = getCSSVar("--rds-font-weight-bold") || "700";
    const weightMuted = getCSSVar("--rds-font-weight-medium") || "500";
    const size = mobile
      ? getCSSVar("--rds-font-size-xs") || "0.75rem"
      : getCSSVar("--rds-font-size-sm") || "0.875rem";
    const family = getCSSVar("--rds-font-family-base") || "sans-serif";
    const labelGap = mobile ? 4 : 8;
    const maxTextX = chart.width - 4;

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    chart.data.datasets.forEach((_dataset, datasetIndex) => {
      const meta = chart.getDatasetMeta(datasetIndex);
      if (meta.hidden) return;
      const seriesActive =
        hoveredSeries === null || datasetIndex === hoveredSeries;
      ctx.fillStyle = seriesActive ? primary : colorWithAlpha(muted, 0.65);
      ctx.font = `${seriesActive ? weightActive : weightMuted} ${size} ${family}`;
      meta.data.forEach((element, index) => {
        const raw = chart.data.datasets[datasetIndex]?.data?.[index];
        if (raw === null || raw === undefined) return;
        const pos = element.tooltipPosition(true);
        if (pos.x == null || pos.y == null) return;
        // Mobile: skip commas so labels fit (4695 vs 4,695).
        const label =
          typeof raw === "number"
            ? mobile
              ? String(raw)
              : raw.toLocaleString("en-US")
            : String(raw);
        const textWidth = ctx.measureText(label).width;
        let x = pos.x + labelGap;
        if (x + textWidth > maxTextX) {
          x = Math.max(chart.chartArea.left, maxTextX - textWidth);
        }
        ctx.fillText(label, x, pos.y);
      });
    });
    ctx.restore();
  },
};

function getOrCreateHistoricTooltip(chart: Chart<"bar">): HTMLDivElement {
  const parent = chart.canvas.parentNode as HTMLElement | null;
  let el = parent?.querySelector(
    ".rds-comp-chart-bar__hover-tooltip",
  ) as HTMLDivElement | null;
  if (!el) {
    el = document.createElement("div");
    // Chart.js mounts this outside React — mirror RdsBox root class.
    el.className = "rds-box rds-comp-chart-bar__hover-tooltip";
    el.setAttribute("role", "tooltip");
    el.style.position = "absolute";
    el.style.pointerEvents = "none";
    // Highcharts-like: Asia → Year 2021 + 4,695 million, green accent.
    el.innerHTML = `
      <span class="rds-comp-chart-bar__hover-tooltip-accent"></span>
      <div class="rds-box rds-comp-chart-bar__hover-tooltip-body">
        <div class="rds-box rds-comp-chart-bar__hover-tooltip-header"></div>
        <div class="rds-box rds-comp-chart-bar__hover-tooltip-rows">
          <div class="rds-box rds-comp-chart-bar__hover-tooltip-row">
            <span class="rds-comp-chart-bar__hover-tooltip-series"></span>
            <span class="rds-comp-chart-bar__hover-tooltip-value"></span>
          </div>
        </div>
      </div>
    `;
    const accent = el.querySelector(
      ".rds-comp-chart-bar__hover-tooltip-accent",
    ) as HTMLElement | null;
    if (accent) accent.style.position = "absolute";
    const rows = el.querySelector(
      ".rds-comp-chart-bar__hover-tooltip-rows",
    ) as HTMLElement | null;
    if (rows) {
      rows.style.display = "flex";
      rows.style.flexDirection = "column";
    }
    const row = el.querySelector(
      ".rds-comp-chart-bar__hover-tooltip-row",
    ) as HTMLElement | null;
    if (row) {
      row.style.display = "flex";
      row.style.flexWrap = "wrap";
      row.style.alignItems = "baseline";
    }
    parent?.appendChild(el);
  }
  return el;
}

const meta = {
  title: "Components/Charts/3 Bar Chart",
  component: RdsCompBarChart,
  parameters: {
    status: { type: "stable" },
    layout: "padded",
    docs: {
      description: {
        component:
          "The **3 Bar Chart** represents grouped category values as horizontal bars. The Historic World Population story shows three year series with pill ends, end labels, series fade on bar/legend hover, and an accent tooltip.",
      },
    },
  },
  tags: ["autodocs", "stable"],
  argTypes: {
    data: {
      description:
        "Chart data containing labels and datasets. Edit data.labels for category names and data.datasets for values and dataset styling.",
      control: "object",
    },
    options: {
      description: "Chart.js configuration options.",
      control: "object",
    },
    height: {
      control: "text",
      description: "Height of the chart.",
    },
    sx: {
      control: "object",
      description: "MUI system styles applied to the chart container.",
    },
    className: {
      control: "text",
      description: "CSS class applied to the chart container.",
    },
    description: {
      control: "text",
      description:
        "Optional visible summary for sighted users; links to the chart via aria-describedby and supplements the hidden data table for screen readers.",
    },
    labels: { control: false, table: { disable: true } },
    dataSets: { control: false, table: { disable: true } },
    chartLabel: { control: false, table: { disable: true } },
    plugins: { control: false, table: { disable: true } },
    customTooltip: { control: false, table: { disable: true } },
    tooltipValueSuffix: { control: false, table: { disable: true } },
    customTooltipOptions: { control: false, table: { disable: true } },
  },
} satisfies Meta<typeof RdsCompBarChart>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Pill radius ≈ half of 15px Highcharts candle. */
const HISTORIC_PILL_RADIUS = 8;

const historicPlugins: Plugin<"bar">[] = [
  historicMobileLayout,
  historicSeriesHover,
  historicBarValueLabels,
];

/**
 * Chart.js port of the Highcharts historic population bar demo:
 * horizontal bars, pill ends, end labels, series fade, accent tooltip.
 * Plugins live in `render` so Storybook CSF can index args.
 */
export const HistoricWorldPopulation: Story = {
  parameters: {
    backgrounds: { default: "transparent", disable: true },
  },
  render: (args) => (
    <RdsCompBarChart {...args} plugins={historicPlugins} />
  ),
  args: {
    id: "bar-chart-historic-world-population",
    className: "rds-comp-chart-bar--historic",
    height: "var(--rds-comp-chart-bar-historic-height)",
    data: {
      labels: ["Africa", "America", "Asia", "Europe"],
      datasets: [
        {
          label: "Year 1990",
          data: [632, 727, 3202, 721],
          backgroundColor: HISTORIC_SOLID[0],
          hoverBackgroundColor: HISTORIC_SOLID[0],
          borderWidth: 0,
          borderRadius: HISTORIC_PILL_RADIUS,
          // Flat at the axis; rounded tip like Highcharts.
          borderSkipped: "start",
        },
        {
          label: "Year 2000",
          data: [814, 841, 3714, 726],
          backgroundColor: HISTORIC_SOLID[1],
          hoverBackgroundColor: HISTORIC_SOLID[1],
          borderWidth: 0,
          borderRadius: HISTORIC_PILL_RADIUS,
          borderSkipped: "start",
        },
        {
          label: "Year 2021",
          data: [1393, 1031, 4695, 745],
          backgroundColor: HISTORIC_SOLID[2],
          hoverBackgroundColor: HISTORIC_SOLID[2],
          borderWidth: 0,
          borderRadius: HISTORIC_PILL_RADIUS,
          borderSkipped: "start",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      animation: {
        duration: 1000,
        easing: "easeOutQuart",
      },
      animations: {
        x: {
          from: 0,
        },
      },
      transitions: {
        active: {
          animation: {
            duration: 0,
          },
        },
        resize: {
          animation: {
            duration: 0,
          },
        },
      },
      interaction: {
        mode: "nearest",
        axis: "xy",
        intersect: false,
      },
      hover: {
        mode: "nearest",
        axis: "xy",
        intersect: false,
      },
      elements: {
        bar: {
          hoverBorderWidth: 0,
        },
      },
      datasets: {
        bar: {
          // Small gap between candles; larger gap between region groups.
          maxBarThickness: HISTORIC_BAR_THICKNESS,
          categoryPercentage: HISTORIC_CATEGORY_PERCENTAGE,
          barPercentage: HISTORIC_BAR_PERCENTAGE,
        },
      },
      layout: {
        padding: {
          right: 56,
          top: 8,
          bottom: 8,
          left: 8,
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          min: 0,
          max: 5000,
          title: {
            display: true,
            text: "Population (millions)",
            align: "end",
          },
          ticks: {
            autoSkip: true,
          },
          grid: {
            display: false,
            drawTicks: false,
            drawOnChartArea: false,
          },
          border: {
            display: false,
          },
        },
        y: {
          title: {
            display: false,
          },
          grid: {
            display: true,
            drawTicks: false,
            drawOnChartArea: true,
            lineWidth: 1,
          },
          border: {
            display: false,
          },
        },
      },
      plugins: {
        legend: {
          position: "right",
          align: "start",
          reverse: false,
          labels: {
            usePointStyle: true,
            pointStyle: "circle",
            padding: 16,
            boxWidth: 10,
            boxHeight: 10,
            color: "var(--rds-text-primary)",
          },
        },
        title: {
          display: true,
          text: "Historic World Population by Region",
          padding: { top: 8, bottom: 4 },
          color: "var(--rds-text-primary)",
        },
        subtitle: {
          display: true,
          text: "List of Continents by Population",
          padding: { bottom: 16 },
          color: "var(--rds-text-secondary)",
        },
        tooltip: {
          enabled: false,
        },
      },
    },
  },
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole("img");
    await expect(chart).toBeInTheDocument();
  },
};
