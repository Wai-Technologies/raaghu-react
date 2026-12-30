import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import dayjs, { type Dayjs } from "dayjs";
import useMediaQuery from "@mui/material/useMediaQuery";
import { extendedBreakpointTokens } from "../../raaghu-react-themes/tokens/design-tokens";
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
import { DATE_RANGE_FORMATS, DAY_KEY_STEPS } from "./rds-comp-date-range-picker.constants";
import { MonthCalendar } from "./rds-comp-date-range-picker-calendar";
import {
  applyTime,
  formatRangeText,
  isDayDisabled,
  isSpanBlocked,
  keyOfDay,
  monthsFor,
  type CalendarSide,
  type DateRangeDraft,
  type PanelConfig,
  type ResolvedPreset,
} from "./rds-comp-date-range-picker-helpers";

const BLOCK = "rds-date-range-picker";
const CUSTOM_KEY = "custom";
const presetKey = (index: number) => `preset-${index}`;
const sameDays = (a: Dayjs | null, b: Dayjs | null, p: ResolvedPreset) => !!a && !!b && p.start.isSame(a, "day") && p.end.isSame(b, "day");

interface RangeListProps {
  presets: ResolvedPreset[];
  activeKey: string | null;
  cfg: PanelConfig;
  onPreset: (index: number) => void;
  onCustom: () => void;
}

const RangeList = ({ presets, activeKey, cfg, onPreset, onCustom }: RangeListProps) => {
  const item = (key: string, label: string, onClick: () => void) => (
    <li key={key}>
      <RdsButton
        variant="transparent"
        layout="text-only"
        textCase="unset"
        aria-pressed={activeKey === key}
        className={`${BLOCK}__range${activeKey === key ? ` ${BLOCK}__range--active` : ""}`}
        onClick={onClick}
      >
        {label}
      </RdsButton>
    </li>
  );

  return (
    <ul className={`${BLOCK}__ranges`} aria-label={cfg.labels.quickRanges}>
      <li className={`${BLOCK}__ranges-title`} aria-hidden="true">
        {cfg.labels.quickSelect}
      </li>
      {presets.map((preset, index) => item(presetKey(index), preset.label, () => onPreset(index)))}
      {cfg.showCustomRange && item(CUSTOM_KEY, cfg.customRangeLabel, onCustom)}
    </ul>
  );
};

export interface RangePanelProps {
  committed: DateRangeDraft;
  presets: ResolvedPreset[];
  cfg: PanelConfig;
  autoFocus: boolean;
  onCommit: (start: Dayjs | null, end: Dayjs | null) => void;
  onCancel: () => void;
  panelId: string;
}

export const RangePanel = ({ committed, presets, cfg, autoFocus, onCommit, onCancel, panelId }: RangePanelProps) => {
  const hasList = !cfg.single && presets.length > 0;
  const oneMonth = useMediaQuery(`(max-width:${extendedBreakpointTokens["840"]})`, { noSsr: true }) && !cfg.timePicker;
  const committedMatch = presets.findIndex((p) => sameDays(committed.start, committed.end, p));

  const [draft, setDraft] = useState<DateRangeDraft>(committed);
  const [hover, setHover] = useState<Dayjs | null>(null);
  const [months, setMonths] = useState(() => monthsFor(committed.start, committed.end, cfg.linked));
  const [activeKey, setActiveKey] = useState<string | null>(() =>
    committedMatch >= 0 ? presetKey(committedMatch) : committed.start ? CUSTOM_KEY : null,
  );
  const [customOpen, setCustomOpen] = useState(committedMatch < 0);
  const [focusDate, setFocusDate] = useState<Dayjs | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pendingFocus = useRef<Dayjs | null>(null);

  const showCalendars = !hasList || cfg.alwaysShowCalendars || cfg.timePicker || customOpen;
  const immediate = cfg.autoApply && !cfg.timePicker;
  const focusDay = (day: Dayjs) =>
    rootRef.current?.querySelector<HTMLElement>(`[data-date="${keyOfDay(day)}"]:not(:disabled)`)?.focus();

  useEffect(() => {
    if (autoFocus) rootRef.current?.querySelector<HTMLElement>('button[data-date][tabindex="0"]')?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (!pendingFocus.current) return;
    focusDay(pendingFocus.current);
    pendingFocus.current = null;
  }, [months]);

  const pick = (day: Dayjs) => {
    const { start, end } = draft;
    if (isSpanBlocked(day, start, end, cfg)) return;
    if (cfg.single) {
      const single = applyTime(day, start, false, cfg);
      setDraft({ start: single, end: null });
      if (immediate) onCommit(single, null);
      return;
    }
    setActiveKey(CUSTOM_KEY);
    if (!start || end || day.isBefore(start, "day")) {
      setDraft({ start: applyTime(day, start, false, cfg), end: null });
      return;
    }
    const picked = applyTime(day, null, true, cfg);
    const next = picked.isBefore(start) ? start : picked;
    setDraft({ start, end: next });
    if (immediate) onCommit(start, next);
  };

  const choosePreset = (index: number) => {
    const { start, end } = presets[index];
    setDraft({ start, end });
    setMonths(monthsFor(start, end, cfg.linked));
    setActiveKey(presetKey(index));
    setCustomOpen(false);
    if (immediate) onCommit(start, end);
  };

  const setMonth = (side: CalendarSide, month: Dayjs) =>
    setMonths((m) => {
      if (!cfg.linked && !cfg.single) return { ...m, [side]: month };
      const left = side === "left" ? month : month.subtract(1, "month");
      return { left, right: left.add(1, "month") };
    });

  const shift = (side: CalendarSide, delta: number) =>
    setMonths((m) =>
      cfg.linked || cfg.single
        ? { left: m.left.add(delta, "month"), right: m.right.add(delta, "month") }
        : { ...m, [side]: m[side].add(delta, "month") },
    );

  const setTime = (which: "start" | "end", next: Dayjs) =>
    setDraft(({ start, end }) =>
      which === "start"
        ? { start: next, end: end && end.isBefore(next) ? next : end }
        : { start, end: start && next.isBefore(start) ? start : next },
    );

  const onDayKeyDown = (event: KeyboardEvent<HTMLButtonElement>, day: Dayjs, side: CalendarSide) => {
    const unit = event.shiftKey ? "year" : "month";
    const target =
      event.key in DAY_KEY_STEPS
        ? day.add(DAY_KEY_STEPS[event.key], "day")
        : event.key === "PageUp"
          ? day.subtract(1, unit)
          : event.key === "PageDown"
            ? day.add(1, unit)
            : null;
    if (!target || isDayDisabled(target, cfg) || isSpanBlocked(target, draft.start, draft.end, cfg)) return;
    event.preventDefault();
    const visible = rootRef.current?.querySelector(`[data-date="${keyOfDay(target)}"]:not(:disabled)`);
    if (visible && !event.key.startsWith("Page")) {
      focusDay(target);
      return;
    }
    pendingFocus.current = target;
    setMonth(side, target.startOf("month"));
  };

  const calendarProps = (side: CalendarSide) => ({
    side,
    month: months[side],
    draft,
    hover,
    cfg,
    roving: focusDate ?? draft.start ?? dayjs(),
    onHover: setHover,
    onPick: pick,
    onShift: (delta: number) => shift(side, delta),
    onSetMonth: (month: Dayjs) => setMonth(side, month),
    onFocusDay: setFocusDate,
    onDayKeyDown,
  });

  const dayCount = draft.start && draft.end ? draft.end.startOf("day").diff(draft.start.startOf("day"), "day") + 1 : 0;
  const summary =
    formatRangeText(draft.start, draft.end, cfg) +
    (dayCount > 1 ? DATE_RANGE_FORMATS.summarySeparator + cfg.labels.dayCount(dayCount) : "");
  const canApply = !!draft.start && (cfg.single || !!draft.end);
  const showFooter = !!summary || !immediate || cfg.showCancel || cfg.showClear;

  return (
    <div className={`${BLOCK}__panel`} id={panelId} ref={rootRef}>
      <div className={`${BLOCK}__body`}>
        {hasList && (
          <RangeList
            presets={presets}
            activeKey={activeKey}
            cfg={cfg}
            onPreset={choosePreset}
            onCustom={() => {
              setCustomOpen(true);
              setActiveKey(CUSTOM_KEY);
            }}
          />
        )}
        {showCalendars && (
          <div className={`${BLOCK}__calendars`}>
            <MonthCalendar
              {...calendarProps("left")}
              showPrev
              showNext={cfg.single || !cfg.linked || oneMonth}
              time={
                cfg.timePicker
                  ? {
                      label: cfg.single ? cfg.labels.time : cfg.labels.startTime,
                      value: draft.start,
                      onChange: (next) => setTime("start", next),
                    }
                  : undefined
              }
            />
            {!cfg.single && !oneMonth && (
              <MonthCalendar
                {...calendarProps("right")}
                showPrev={!cfg.linked}
                showNext
                time={
                  cfg.timePicker
                    ? { label: cfg.labels.endTime, value: draft.end, onChange: (next) => setTime("end", next) }
                    : undefined
                }
              />
            )}
          </div>
        )}
      </div>
      {showFooter && (
        <div className={`${BLOCK}__footer`}>
          <span className={`${BLOCK}__selected`} aria-live="polite">
            {summary}
          </span>
          <div className={`${BLOCK}__actions`}>
            {cfg.showClear && (
              <RdsButton variant="transparent" size="small" textCase="unset" onClick={() => onCommit(null, null)}>
                {cfg.clearLabel}
              </RdsButton>
            )}
            {cfg.showCancel && (
              <RdsButton variant="outlined" size="small" textCase="unset" onClick={onCancel}>
                {cfg.cancelLabel}
              </RdsButton>
            )}
            {!immediate && (
              <RdsButton variant="filled" size="small" textCase="unset" disabled={!canApply} onClick={() => onCommit(draft.start, draft.end)}>
                {cfg.applyLabel}
              </RdsButton>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
