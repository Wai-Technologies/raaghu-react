export const DATE_RANGE_LABELS = {
  placeholderRange: "Select date range",
  placeholderSingle: "Select date",
  dialog: "Choose date range",
  quickRanges: "Quick ranges",
  quickSelect: "Quick select",
  customRange: "Custom Range",
  apply: "Apply",
  cancel: "Cancel",
  clear: "Clear",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  selectYear: "Select year",
  years: "Years",
  week: "Week",
  time: "Time",
  startTime: "Start time",
  endTime: "End time",
  am: "AM",
  pm: "PM",
  meridiem: "AM or PM",
  hour: "hour",
  minute: "minute",
  second: "second",
  presets: {
    today: "Today",
    yesterday: "Yesterday",
    last7Days: "Last 7 Days",
    last30Days: "Last 30 Days",
    thisMonth: "This Month",
    lastMonth: "Last Month",
  },
  chooseMonth: (name: string) => `${name}, choose month`,
  chooseYear: (year: number) => `${year}, choose year`,
  monthsOf: (year: number) => `Months of ${year}`,
  dayCount: (count: number) => `${count} days`,
};

export type DateRangeLabels = typeof DATE_RANGE_LABELS;

export const DATE_RANGE_DEFAULTS = {
  separator: " - ",
  firstDay: 0,
  timeIncrement: 1,
  opens: "right",
  drops: "down",
} as const;

export const DATE_RANGE_FORMATS = {
  date: "MM/DD/YYYY",
  time24: "HH:mm",
  time12: "hh:mm",
  seconds: ":ss",
  meridiem: " A",
  summarySeparator: " · ",
} as const;

export const DATE_RANGE_GRID = {
  daysInWeek: 7,
  weeksInGrid: 6,
  monthsInYear: 12,
  weekNumberDayIndex: 3,
  yearSpan: 100,
  referenceYear: 2000,
  referenceSundayDate: 2,
} as const;

export const DATE_RANGE_TIME = {
  hours: 24,
  hours12: 12,
  minutes: 60,
  seconds: 60,
  endOfDayHour: 23,
  endOfDayMinute: 59,
  endOfDaySecond: 59,
} as const;

export const DAY_KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -DATE_RANGE_GRID.daysInWeek,
  ArrowDown: DATE_RANGE_GRID.daysInWeek,
};
