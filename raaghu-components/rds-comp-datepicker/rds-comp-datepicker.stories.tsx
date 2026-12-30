import RdsCompDatepicker from "./rds-comp-datepicker";
import SettingsIcon from "@mui/icons-material/Settings";
import { DatePickerLayout } from "./rds-comp-datepicker.types";
import RdsCompDateRangePicker from "./rds-comp-date-range-picker";
import type { RdsCompDateRangePickerProps } from "./rds-comp-date-range-picker.types";
import { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from 'storybook/test';

const meta: Meta = {
    title: 'Components/Date Picker',
    component: RdsCompDatepicker,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
        docs :{
            story: { inline: true, height: '290px' },
            description: {
        component:
            'The Date Picker component is an interactive UI element for selecting dates in various formats. It supports multiple display styles (Dropdown, Selector), layout options (Default, Month Picker, Year Picker, Multi Month), and semantic disabled and required options.'
    },
            source:{
                transform: (code: string) => {
                   
                    code = code.replace(/layout="([^"]+)"/g, (match, p1) => `layout={DatePickerLayout.${p1.replace(/\s+/g, '')}}`);
                    code = code.replace(/layout:\s*"([^"]+)"/g, (match, p1) => `layout: DatePickerLayout.${p1.replace(/\s+/g, '')}`);
                    return code;
                }
            }
        }
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
        className: { control: 'text', description: 'CSS class applied to the date picker root.' },
        sx: { control: 'object', description: 'MUI system styles applied to the date picker root.' },
        ref: { control: false, description: 'React ref to the date picker root; assign it in code.' },
        variant: {
            options: ["dropdown", "selector"],
            control: { type: "select" },
        },
        layout: {
            options: ["Default", "Month Picker", "Year Picker", "Multi Month"],
            control: { type: "select" },
        }, 
        type: {
            options: ["Default", "Custom"],
            control: { type: "select" },
        },
        selected: {
            control: { type: "boolean" },
            description: "Applies the selected appearance to the date picker.",
        },
        disabled: {
    control: { type: "boolean" },
    description: "Disables the date picker when true.",
},
        openPickerIcon: {
            options: ["calendar", "dashboard_settings"],
            mapping: { calendar: undefined, dashboard_settings: <SettingsIcon className="rds-datepicker__calendar-icon" /> },
            control: { type: "select" },
        },
    },
} satisfies Meta<typeof RdsCompDatepicker>;

export default meta;
type Story = StoryObj<typeof RdsCompDatepicker>;

export const Default: Story = {
    args: {
        type: "Custom",
        showTitle: true,
        datePickerLabel: "Date",
        required: true,
        placeholder: "Select Date",
        openPickerIcon: "calendar",
        variant: "selector",
        layout: DatePickerLayout.Default,
        selected: false,
    },
    play: async ({ canvas }) => {
        const input = await canvas.findByPlaceholderText(/select date/i);
        await expect(input).toBeInTheDocument();
    },
} satisfies Story;
Default.parameters = { controls: { include: ['type','openPickerIcon','layout','showTitle','datePickerLabel','required','disabled','placeholder','variant','selected','className','sx','ref'] } };

type RangeProp = keyof RdsCompDateRangePickerProps;
type RangeStory = StoryObj<typeof RdsCompDateRangePicker>;

type RangeControl = { control: string | { type: string; min?: number; max?: number; step?: number }; options?: unknown[] };

const RANGE_CONTROLS: Partial<Record<RangeProp, RangeControl>> = {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    clearable: { control: 'boolean' },
    showCancel: { control: 'boolean' },
    showClearButton: { control: 'boolean' },
    autoApply: { control: 'boolean' },
    alwaysShowCalendars: { control: 'boolean' },
    linkedCalendars: { control: 'boolean' },
    showWeekNumbers: { control: 'boolean' },
    showDropdowns: { control: 'boolean' },
    showCustomRangeLabel: { control: 'boolean' },
    singleDatePicker: { control: 'boolean' },
    timePicker: { control: 'boolean' },
    timePicker24Hour: { control: 'boolean' },
    timePickerSeconds: { control: 'boolean' },
    timePickerIncrement: { control: { type: 'number', min: 1, max: 30, step: 1 } },
    minSpan: { control: { type: 'number', min: 1, step: 1 } },
    maxSpan: { control: { type: 'number', min: 1, step: 1 } },
    firstDay: { control: 'select', options: [0, 1, 2, 3, 4, 5, 6] },
    opens: { control: 'select', options: ['left', 'right', 'center'] },
    drops: { control: 'select', options: ['down', 'up'] },
};

const RANGE_DEFAULTS: RdsCompDateRangePickerProps = {
    required: false,
    disabled: false,
    clearable: false,
    showCancel: false,
    showClearButton: false,
    autoApply: false,
    alwaysShowCalendars: true,
    linkedCalendars: true,
    showWeekNumbers: false,
    showDropdowns: false,
    showCustomRangeLabel: true,
    singleDatePicker: false,
    timePicker: false,
    timePicker24Hour: true,
    timePickerSeconds: false,
    timePickerIncrement: 1,
    firstDay: 0,
    opens: 'right',
    drops: 'down',
};

const rangeStory = (args: RdsCompDateRangePickerProps, controls: RangeProp[], description: string): RangeStory => ({
    args: { ...Object.fromEntries(controls.filter((key) => key in RANGE_DEFAULTS).map((key) => [key, RANGE_DEFAULTS[key]])), ...args },
    argTypes: Object.fromEntries(controls.map((key) => [key, RANGE_CONTROLS[key]])),
    parameters: {
        controls: { include: controls },
        docs: { story: { inline: false, height: '520px' }, description: { story: description } },
    },
    render: (storyArgs) => <RdsCompDateRangePicker {...storyArgs} />,
});

export const AdvancedDateRange = rangeStory(
    { label: 'Date range', showCancel: true, clearable: true },
    ['label', 'placeholder', 'required', 'disabled', 'clearable', 'showCancel', 'showClearButton', 'showCustomRangeLabel', 'alwaysShowCalendars', 'opens', 'drops'],
    'Dual linked calendars with quick-select ranges (Today to Last Month), a Custom Range entry, Apply and Cancel actions, and a clear button in the field.',
);
AdvancedDateRange.play = async ({ canvas }) => {
    await expect(await canvas.findByPlaceholderText(/select date range/i)).toBeInTheDocument();
};

export const WithTimePicker = rangeStory(
    { label: 'Date and time range', timePicker: true, timePicker24Hour: false, timePickerIncrement: 5, showCancel: true },
    ['label', 'disabled', 'timePicker24Hour', 'timePickerSeconds', 'timePickerIncrement', 'showCancel'],
    'Adds a start and end time under the calendars. Set `timePicker24Hour` to false for AM/PM and `timePickerSeconds` for seconds.',
);

export const AutoApplyWithDropdowns = rangeStory(
    { label: 'Report period', autoApply: true, showDropdowns: true, showWeekNumbers: true, firstDay: 1 },
    ['label', 'disabled', 'autoApply', 'showDropdowns', 'showWeekNumbers', 'alwaysShowCalendars', 'firstDay'],
    'Applies as soon as the second date is picked, with month and year dropdowns, ISO week numbers and Monday as first day.',
);

export const SingleDate = rangeStory(
    { label: 'Due date', singleDatePicker: true, autoApply: true },
    ['label', 'placeholder', 'required', 'disabled', 'clearable', 'autoApply', 'showDropdowns', 'showCancel'],
    'One calendar, one date.',
);

export const MinMaxAndUnlinked = rangeStory(
    {
        label: 'Booking window',
        linkedCalendars: false,
        minDate: new Date(new Date().getFullYear(), new Date().getMonth() - 2, 1),
        maxDate: new Date(new Date().getFullYear(), new Date().getMonth() + 3, 0),
        opens: 'right',
        showCancel: true,
    },
    ['label', 'disabled', 'linkedCalendars', 'showCancel', 'opens', 'drops'],
    'Dates outside `minDate` and `maxDate` are disabled and presets are clipped to them. The calendars move independently.',
);

export const DisabledDates = rangeStory(
    { label: 'Working days', ranges: [], isInvalidDate: (date: Date) => date.getDay() % 6 === 0, showCancel: true },
    ['label', 'disabled', 'singleDatePicker', 'showCancel', 'autoApply'],
    'Pass `isInvalidDate` to disable individual days, here weekends. A range cannot start or end on a disabled day.',
);

export const LimitedRangeLength = rangeStory(
    { label: 'Report window', minSpan: 2, maxSpan: 14, showCancel: true },
    ['label', 'disabled', 'minSpan', 'maxSpan', 'showCancel', 'autoApply'],
    'A range must cover between `minSpan` and `maxSpan` days, counting both ends. Days outside the limit are disabled once the start is picked, and quick ranges that do not fit are hidden.',
);

export const TranslatedLabels = rangeStory(
    {
        label: 'Zeitraum',
        showCancel: true,
        firstDay: 1,
        locale: 'de',
        applyLabel: 'Übernehmen',
        cancelLabel: 'Abbrechen',
        labels: {
            placeholderRange: 'Zeitraum wählen',
            quickSelect: 'Schnellauswahl',
            customRange: 'Benutzerdefiniert',
            dialog: 'Zeitraum auswählen',
            previousMonth: 'Voriger Monat',
            nextMonth: 'Nächster Monat',
            dayCount: (count: number) => `${count} Tage`,
            presets: { today: 'Heute', yesterday: 'Gestern', last7Days: 'Letzte 7 Tage', last30Days: 'Letzte 30 Tage', thisMonth: 'Dieser Monat', lastMonth: 'Letzter Monat' },
        },
    },
    ['label', 'disabled', 'showCancel'],
    'Pass `labels` to translate the built-in texts and `locale` for month and weekday names. Keys you leave out keep their English default.',
);

export const Inline = rangeStory(
    { inline: true, showCancel: true },
    ['showCancel', 'linkedCalendars', 'alwaysShowCalendars', 'showWeekNumbers', 'singleDatePicker', 'timePicker'],
    'The panel rendered in place, with no field or popup.',
);
