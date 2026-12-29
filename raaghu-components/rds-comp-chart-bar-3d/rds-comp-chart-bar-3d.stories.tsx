import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Chart, ChartDataset, ChartEvent, ChartOptions, Plugin } from "chart.js";
import { expect } from "storybook/test";
import { extendedBreakpointTokens } from "../../raaghu-react-themes/tokens/design-tokens";
import { isDarkMode } from "../../raaghu-react-themes/src/provider/theme-utils";
import {
  CHART_NAMED_VARS,
  CHART_SERIES_VARS,
  chartTextColor,
  getCSSVar,
} from "../chart-shared/chart-utils";
import RdsCompBar3dChart, { type RdsCompBar3dChartProps } from "./rds-comp-chart-bar-3d";

const HISTORIC_SOLID = [
  CHART_NAMED_VARS.blueBright,
  CHART_NAMED_VARS.purple,
  CHART_SERIES_VARS[6],
] as const;

const HISTORIC_BAR_THICKNESS = 16;
const HISTORIC_CATEGORY_PERCENTAGE = 0.72;
const HISTORIC_BAR_PERCENTAGE = 0.7;

const INACTIVE_OPACITY = 0.35;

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

type LegendPosition = "top" | "left" | "bottom" | "right" | "center" | "chartArea";

type HistoricPrefsBar = Partial<
  Pick<HistoricPrefs, "categoryPercentage" | "barPercentage" | "maxBarThickness" | "barThickness">
>;

type HistoricPrefs = {
  legendPosition: LegendPosition;
  legendLabels: Record<string, unknown>;
  labelPad: number | undefined;
  categoryPercentage: number;
  barPercentage: number;
  maxBarThickness: number | undefined;
  barThickness: number | "flex" | undefined;
  xTitleDisplay: boolean;
};

/** Consumer settings read from each raw options object before layout adjusts them. */
const historicPrefs = new WeakMap<object, HistoricPrefs>();

function readHistoricPrefs(chart: Chart<"bar">): HistoricPrefs {
  const raw = (chart.config.options ?? chart.options) as ChartOptions<"bar">;
  const cached = historicPrefs.get(raw);
  if (cached) return cached;
  const legend = raw.plugins?.legend ?? {};
  const bar = (raw.datasets?.bar ?? {}) as HistoricPrefsBar;
  const x = (raw.scales?.x ?? {}) as { title?: { display?: boolean } };
  const labels = { ...(legend.labels ?? {}) } as Record<string, unknown>;
  const prefs: HistoricPrefs = {
    legendPosition: (legend.position as LegendPosition | undefined) ?? "right",
    legendLabels: labels,
    labelPad: labels.padding as number | undefined,
    categoryPercentage: bar.categoryPercentage ?? HISTORIC_CATEGORY_PERCENTAGE,
    barPercentage: bar.barPercentage ?? HISTORIC_BAR_PERCENTAGE,
    maxBarThickness: "maxBarThickness" in bar ? bar.maxBarThickness : HISTORIC_BAR_THICKNESS,
    barThickness: bar.barThickness,
    xTitleDisplay: x.title?.display ?? true,
  };
  historicPrefs.set(raw, prefs);
  return prefs;
}

type LegendHitBox = { left: number; top: number; width: number; height: number };
type LegendWithHitBoxes = NonNullable<Chart<"bar">["legend"]> & {
  legendHitBoxes?: LegendHitBox[];
};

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

type BarDataset = ChartDataset<"bar">;

/** Dataset fills as given by the consumer, captured before hover highlighting. */
const datasetFills = new WeakMap<BarDataset, unknown>();

function seriesColorAt(dataset: BarDataset, datasetIndex: number, index: number): string {
  if (!datasetFills.has(dataset)) datasetFills.set(dataset, dataset.backgroundColor);
  const fill = datasetFills.get(dataset);
  const color = Array.isArray(fill) ? (fill[index] ?? fill[0]) : fill;
  const fallback =
    HISTORIC_SOLID[datasetIndex] ?? CHART_SERIES_VARS[datasetIndex % CHART_SERIES_VARS.length];
  return resolveCssColor(typeof color === "string" && color ? color : fallback);
}

function formatMillions(value: number): string {
  return `${value.toLocaleString("en-US")} million`;
}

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
  const seriesColor = seriesColorAt(dataset, point.datasetIndex, point.index);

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
    valueEl.style.color = getCSSVar("--rds-tooltip-color") || "";
  }

  const pos = element.tooltipPosition(true);
  const { offsetLeft, offsetTop } = chart.canvas;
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

function paintSeries(chart: HistoricChart, series: number | null): void {
  chart.data.datasets.forEach((dataset, datasetIndex) => {
    const fills = dataset.data.map((_, index) => {
      const solid = seriesColorAt(dataset, datasetIndex, index);
      return series === null || datasetIndex === series
        ? solid
        : colorWithAlpha(solid, INACTIVE_OPACITY);
    });
    dataset.backgroundColor = fills;
    dataset.hoverBackgroundColor = fills;
    dataset.borderColor = fills;
    dataset.hoverBorderColor = fills;
  });
}

function applyHistoricSeriesHighlight(
  chart: HistoricChart,
  series: number | null,
): void {
  if (chart.$rdsActiveSeries === series) return;
  chart.$rdsActiveSeries = series;
  paintSeries(chart, series);
  chart.update("none");
}

const historicSeriesHover: Plugin<"bar"> = {
  id: "rdsHistoricSeriesHover",
  beforeUpdate(chart) {
    const historic = chart as HistoricChart;
    if (chart.data.datasets.some((dataset) => !datasetFills.has(dataset))) {
      paintSeries(historic, historic.$rdsActiveSeries ?? null);
    }
  },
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
    historic.$rdsHoverPoint = point;
    showHistoricTooltip(historic, point);
  },
};

function applyHistoricMobileLayout(chart: HistoricChart): boolean {
  const mobile = chart.width > 0 && chart.width < HISTORIC_MOBILE_MAX_WIDTH;
  const prefs = readHistoricPrefs(chart);
  const legend = chart.options.plugins?.legend;
  const desiredLegendPosition =
    mobile && prefs.legendPosition === "right" ? "bottom" : prefs.legendPosition;
  const sideLegend = desiredLegendPosition === "right" || desiredLegendPosition === "left";
  const needsUpdate =
    chart.$rdsHistoricMobile !== mobile ||
    legend?.position !== desiredLegendPosition;

  chart.$rdsHistoricMobile = mobile;

  const title = chart.options.plugins?.title;
  const subtitle = chart.options.plugins?.subtitle;
  const layout = chart.options.layout;
  const xScale = chart.options.scales?.x;

  const legendTextColor = isDarkMode()
    ? getCSSVar("--rds-neutral-0") ||
      getCSSVar("--rds-color-white") ||
      chartTextColor()
    : chartTextColor();

  if (legend) {
    legend.display ??= true;
    legend.position = desiredLegendPosition;
    legend.align = mobile || !sideLegend ? "center" : "start";
    legend.fullSize = true;
    legend.labels = {
      boxWidth: 10,
      boxHeight: 10,
      usePointStyle: true,
      pointStyle: "circle",
      font: { size: mobile ? 11 : 12 },
      ...prefs.legendLabels,
      padding: mobile ? (prefs.labelPad ?? 16) - 4 : (prefs.labelPad ?? 16),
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

  const barOpts = chart.options.datasets?.bar as HistoricPrefsBar | undefined;
  if (barOpts) {
    barOpts.maxBarThickness = prefs.maxBarThickness;
    barOpts.categoryPercentage = mobile
      ? Math.max(prefs.categoryPercentage - 0.06, 0.1)
      : prefs.categoryPercentage;
    barOpts.barPercentage = mobile
      ? Math.max(prefs.barPercentage - 0.05, 0.1)
      : prefs.barPercentage;
    barOpts.barThickness = prefs.barThickness;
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
      xScale.title.display = mobile ? false : prefs.xTitleDisplay;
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
    el.className = "rds-box rds-comp-chart-bar__hover-tooltip";
    el.setAttribute("role", "tooltip");
    el.style.position = "absolute";
    el.style.pointerEvents = "none";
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

type StoryArgs = RdsCompBar3dChartProps & { showLegend?: boolean };

const meta: Meta<StoryArgs> = {
  title: "Components/Charts/3D Bar Chart",
  component: RdsCompBar3dChart,
  parameters: {
    status: { type: "stable" },
    layout: "padded",
    docs: {
      description: {
        component:
          "3D version of the Bar Chart. It takes the same `data` and `options` and draws each bar with depth. Configure the look with `options3d` (`enabled`, `depth`, `alpha`) and the spacing with `options.datasets.bar.categoryPercentage` and `barPercentage`. Import from `@waiin/raaghu-react/charts`.",
      },
    },
  },
  tags: ["autodocs", "stable"],
  argTypes: {
    data: { control: "object", description: "Chart data containing labels and datasets." },
    options: { control: "object", description: "Chart.js configuration options." },
    options3d: { control: "object", description: "3D look of the bars (enabled, depth, alpha)." },
    showLegend: {
      control: "boolean",
      description: "Story-only control that toggles `options.plugins.legend.display`.",
    },
    description: { control: "text", description: "Optional visible summary below the chart." },
    labels: { control: false, table: { disable: true } },
    dataSets: { control: false, table: { disable: true } },
    chartLabel: { control: false, table: { disable: true } },
    plugins: { control: false, table: { disable: true } },
    layout: { control: false, table: { disable: true } },
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

const HISTORIC_PILL_RADIUS = 8;

const historicPlugins: Plugin<"bar">[] = [
  historicMobileLayout,
  historicSeriesHover,
  historicBarValueLabels,
];

export const Default: Story = {
  parameters: {
    backgrounds: { default: "transparent", disable: true },
  },
  render: ({ showLegend = true, options, ...args }) => (
    <RdsCompBar3dChart
      {...args}
      options={{
        ...options,
        plugins: {
          ...options.plugins,
          legend: {
            ...options.plugins?.legend,
            display: showLegend && options.plugins?.legend?.display !== false,
          },
        },
      }}
      plugins={historicPlugins}
    />
  ),
  args: {
    id: "bar-3d-default",
    showLegend: true,
    ariaLabel: "Historic World Population by Region",
    options3d: { enabled: true, depth: 8, alpha: 45 },
    layout: "historic",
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
          suggestedMax: 5000,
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
          display: true,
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

export const HistoricWorldPopulation: Story = {
  ...Default,
  args: {
    ...Default.args,
    id: "bar-3d-historic-world-population",
  },
};
