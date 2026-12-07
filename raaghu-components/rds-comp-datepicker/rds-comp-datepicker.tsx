import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { forwardRefWithIndexSignature } from "../../raaghu-elements/shared/utils/forward-ref";
import clsx from 'clsx';
import Box from "@mui/material/Box";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./rds-comp-datepicker.scss";
import {
    CustomButtons,
    CustomInputWithClear,
    ExampleCustomInput,
    getDayClassName,
    getYesterdayDate,
    getTodayDate,
    getLastSevenDaysDate,
    getLastFourteenDaysDate,
    renderDatePickerStateView,
    renderDatePickerTypeView
} from './rds-comp-datepicker-utils';
import {
    DatePickerState,
    type RdsCompDatepickerProps,
} from './rds-comp-datepicker.types';

const SafeDatePicker = DatePicker;

const RdsDatepicker = forwardRefWithIndexSignature<HTMLDivElement, RdsCompDatepickerProps>(function RdsDatepicker({
    selectedDate,
    dateForEdit,
    titleText,
    onDatePicker,
    datePickerStyleType,
    state,
    layout,
    customDate,
    controls,
    placeholderText,
    type,
    changeIcon,
    value,
    defaultValue,
    onChange,
    minDate,
    maxDate,
    disabled,
    required,
    className,
    sx,
    style,
    ...legacyProps
}, ref) {
    const legacyShowTitle = typeof legacyProps['showTitle'] === 'boolean' ? (legacyProps['showTitle'] as boolean) : undefined;
    const legacyIsDisabled = typeof legacyProps['isDisabled'] === 'boolean' ? (legacyProps['isDisabled'] as boolean) : undefined;
    const legacyIsMandatory = typeof legacyProps['isMandatory'] === 'boolean' ? (legacyProps['isMandatory'] as boolean) : undefined;
    const legacyShowClearDate = typeof legacyProps['showClearDate'] === 'boolean' ? (legacyProps['showClearDate'] as boolean) : undefined;
    const legacyIsDefaultDate = typeof legacyProps['isDefaultDate'] === 'boolean' ? (legacyProps['isDefaultDate'] as boolean) : undefined;

    const showTitle = controls?.title ? controls.title === 'visible' : (legacyShowTitle ?? false);
    const isDisabled = disabled ?? (controls?.disabled ? controls.disabled === 'on' : (legacyIsDisabled ?? false));
    const isMandatory = required ?? (controls?.mandatory ? controls.mandatory === 'required' : (legacyIsMandatory ?? false));
    const editValue = value !== undefined ? value : dateForEdit;
    const showClearDate = controls?.clearDate ? controls.clearDate === 'visible' : (legacyShowClearDate ?? false);
    const isDefaultDate = controls?.defaultDate ? controls.defaultDate === 'on' : (legacyIsDefaultDate ?? false);

    const {
        showTitle: _legacyShowTitle,
        isDisabled: _legacyIsDisabled,
        isMandatory: _legacyIsMandatory,
        showClearDate: _legacyShowClearDate,
        isDefaultDate: _legacyIsDefaultDate,
        ...restProps
    } = legacyProps as typeof legacyProps & {
        showTitle?: boolean;
        isDisabled?: boolean;
        isMandatory?: boolean;
        showClearDate?: boolean;
        isDefaultDate?: boolean;
    };

    const today = useMemo(() => new Date(), []); 
    const [pickerState, setPickerState] = useState(() => {
        const initial = editValue ?? defaultValue;
        const start = initial ? new Date(initial) : (isDefaultDate ? today : null);
        return {
            dropdownDisplayValue: start ? start.toDateString().slice(4) : "",
            activeList: "custom",
            startDate: start as Date | null,
            endDate: null as Date | null,
            isDropdownOpen: false,
        };
    });
    const { activeList, endDate, isDropdownOpen } = pickerState;
    const isControlled = value !== undefined;
    const controlledStartDate = useMemo(() => (value ? new Date(value) : null), [value]);
    const startDate = isControlled ? controlledStartDate : pickerState.startDate;
    const dropdownDisplayValue = isControlled && !controlledStartDate ? "" : pickerState.dropdownDisplayValue;
    const updatePickerState = useCallback((updates: Partial<typeof pickerState> | ((prev: typeof pickerState) => Partial<typeof pickerState>)) => {
        setPickerState((prev) => ({
            ...prev,
            ...(typeof updates === 'function' ? updates(prev) : updates),
        }));
    }, []);
    const prevEditValueRef = useRef(editValue);
    useEffect(() => {
        if (editValue !== prevEditValueRef.current) {
            prevEditValueRef.current = editValue;
            if (editValue || value !== undefined) {
                const newDate = editValue ? new Date(editValue) : null;
                updatePickerState({ startDate: newDate, dropdownDisplayValue: newDate ? newDate.toDateString().slice(4) : "" });
            }
        }
    }, [editValue, value, updatePickerState]);

    const initializedDefaultsRef = useRef(false);
    useEffect(() => {
        if (!initializedDefaultsRef.current && isDefaultDate && value === undefined && defaultValue === undefined) {
            initializedDefaultsRef.current = true;
            updatePickerState({ startDate: today, dropdownDisplayValue: today.toDateString().slice(4) });
        }
    }, [isDefaultDate, today, value, defaultValue, updatePickerState]);
    const datePickerRef = useRef<DatePicker | null>(null);
    const expandedDatePickerRef = useRef<DatePicker | null>(null);
    const selectedDatePickerRef = useRef<DatePicker | null>(null);
    const showState = state === DatePickerState.Expanded || state === DatePickerState.Selected;
    const showType = !showState;

    const emitChange = useCallback((next: Date | null | [Date | null, Date | null]) => {
        if (typeof onDatePicker === 'function') onDatePicker(next as Date);
        onChange?.(next);
    }, [onDatePicker, onChange]);

    const onRangeChange = useCallback((dates: [Date | null, Date | null]) => {
        if (customDate && typeof customDate === 'function') {
            customDate(dates);
        }
        const [start, end] = dates;
        updatePickerState({
            startDate: start,
            endDate: end,
            dropdownDisplayValue:
            start ? start.toDateString().slice(4) +
                (end ? " - " + end.toDateString().slice(4) : "") : "",
            isDropdownOpen: false,
        });
        emitChange([start, end]);
    }, [customDate, emitChange, updatePickerState]);

    const handlerDateChange = useCallback((date: Date | null) => {
        updatePickerState({ startDate: date });
        if (typeof selectedDate === 'function') selectedDate(date);
        emitChange(date);
    }, [selectedDate, emitChange, updatePickerState]);

    const handlerDateTimeChange = useCallback((date: any) => {
        if (date != null) {
            updatePickerState({ startDate: date });
        } else {
            updatePickerState({ startDate: new Date() });
        }
        if (typeof selectedDate === 'function') {
            selectedDate(date);
        }
        emitChange(date);
    }, [selectedDate, emitChange, updatePickerState]); 
    
    const toggleDropdown = useCallback(() => {
        if (!isDisabled) {
            updatePickerState((prev) => ({ isDropdownOpen: !prev.isDropdownOpen }));
        }
    }, [isDisabled, updatePickerState]); 
    
    const clearDate = useCallback(() => {
        if (!isDisabled) {
            updatePickerState({ startDate: null, endDate: null, dropdownDisplayValue: "" });
            if (typeof selectedDate === 'function') {
                selectedDate(null);
            }
            emitChange(type === "Custom" ? [null, null] : null);
            if (typeof customDate === 'function') {
                customDate([null, null]);
            }
        }
    }, [isDisabled, selectedDate, emitChange, customDate, type, updatePickerState]);

    const yesterdayClickHandler = useCallback(() => {
        const today = new Date();
        updatePickerState({ activeList: "yesterday" });
        const newDate = getYesterdayDate(today);
        onRangeChange([newDate, newDate]);
        updatePickerState({ dropdownDisplayValue: newDate.toDateString().slice(4) });
    }, [onRangeChange, updatePickerState]);

    const todayClickHandler = useCallback(() => {
        const today = new Date();
        updatePickerState({ activeList: "today" });
        const { todayDate, newDate } = getTodayDate(today);
        onRangeChange([todayDate, newDate]); 
        updatePickerState({ dropdownDisplayValue: newDate.toDateString().slice(4) });
    }, [onRangeChange, updatePickerState]);

    const lastSevenDaysClickHandler = useCallback(() => {
        const today = new Date();
        updatePickerState({ activeList: "lastSeven" });
        const newDate = getLastSevenDaysDate(today);
        onRangeChange([newDate, today]);
        updatePickerState({ dropdownDisplayValue:
            newDate.toDateString().slice(4) + " - " + today.toDateString().slice(4)
        });
    }, [onRangeChange, updatePickerState]);

    const lastFourteenDaysClickHandler = useCallback(() => {
        const today = new Date();
        updatePickerState({ activeList: "lastFourteen" });
        const newDate = getLastFourteenDaysDate(today);
        onRangeChange([newDate, today]);
        updatePickerState({ dropdownDisplayValue:
            newDate.toDateString().slice(4) + " - " + today.toDateString().slice(4)
        });
    }, [onRangeChange, updatePickerState]);

    const customDropdownRef = useRef<HTMLDivElement>(null);
    const activateCustom = useCallback(() => updatePickerState({ activeList: "custom" }), [updatePickerState]);
    useEffect(() => {
        if (!isDropdownOpen) return;
        const onPointerDown = (event: PointerEvent) => {
            const root = customDropdownRef.current;
            if (root && event.target instanceof Node && !root.contains(event.target)) {
                updatePickerState({ isDropdownOpen: false });
            }
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") updatePickerState({ isDropdownOpen: false });
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [isDropdownOpen, updatePickerState]);

    const dayClassName = useCallback((date: Date) => getDayClassName(date, startDate), [startDate]);

    useEffect(() => {
        if (state === DatePickerState.Expanded) {
            const timeoutId = window.setTimeout(() => {
                if (expandedDatePickerRef.current) {
                    expandedDatePickerRef.current.setOpen(true);
                }
            }, 100);

            return () => {
                window.clearTimeout(timeoutId);
            };
        }
    }, [state]);

    const sharedProps = useMemo(
        () => ({
            ...restProps,
            selectedDate,
            dateForEdit,
            titleText,
            showTitle,
            onDatePicker,
            datePickerStyleType,
            state,
            layout,
            customDate,
            isDisabled,
            isMandatory,
            placeholderText,
            type,
            changeIcon,
            minDate,
            maxDate,
            showClearDate,
            isDefaultDate,
            SafeDatePicker,
            clearDate,
        }),
        [
            restProps, selectedDate, dateForEdit, titleText, showTitle, onDatePicker, datePickerStyleType, state, layout,
            customDate, isDisabled, isMandatory, placeholderText, type, changeIcon, minDate, maxDate, showClearDate, isDefaultDate, clearDate,
        ]
    );

    return (
        <Box ref={ref} className={clsx("rds-datepicker__field", className)} sx={sx} style={style}>
            <label
                className={clsx("rds-datepicker__label", !showTitle && "rds-datepicker__label--hidden")}
                aria-hidden={!showTitle}
            >
                {showTitle && titleText ? titleText : '\u00A0'}
                {showTitle && isMandatory && <span className="rds-datepicker__mandatory-indicator"> *</span>}
            </label>
            {showState && renderDatePickerStateView(
                state || DatePickerState.Default,
                startDate,
                handlerDateChange,
                handlerDateTimeChange,
                sharedProps,
                datePickerRef,
                expandedDatePickerRef,
                selectedDatePickerRef,
                dayClassName,
                CustomInputWithClear,
                CustomButtons
            )}
            {showType && renderDatePickerTypeView(
                type || 'Default',
                startDate,
                endDate,
                handlerDateChange,
                onRangeChange,
                sharedProps,
                isDropdownOpen,
                toggleDropdown,
                dropdownDisplayValue,
                datePickerRef,
                activeList,
                todayClickHandler,
                yesterdayClickHandler,
                lastSevenDaysClickHandler,
                lastFourteenDaysClickHandler,
                dayClassName,
                CustomInputWithClear,
                ExampleCustomInput,
                CustomButtons,
                activateCustom,
                customDropdownRef
            )}
        </Box>
    );
});
RdsDatepicker.displayName = "RdsCompDatepicker";
export default RdsDatepicker;