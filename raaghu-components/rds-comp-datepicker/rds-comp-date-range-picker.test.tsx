import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompDateRangePicker from './rds-comp-date-range-picker';
import type { RdsCompDateRangePickerProps } from './rds-comp-date-range-picker.types';

jest.mock('./rds-comp-datepicker.scss', () => ({}));
jest.mock('./rds-comp-date-range-picker.scss', () => ({}));

jest.setTimeout(30000);

const base = new Date(2026, 5, 15);
const setup = (props: RdsCompDateRangePickerProps = {}) => render(<RdsCompDateRangePicker {...props} />);
const open = async () => userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
const dayIn = (side: 'left' | 'right', date: string) =>
  document.querySelector<HTMLButtonElement>(`[data-side="${side}"] [data-date="${date}"]`) as HTMLButtonElement;

describe('RdsCompDateRangePicker', () => {
  it('renders the field with a placeholder and is closed by default', () => {
    setup({ label: 'Range' });
    expect(screen.getByPlaceholderText('Select date range')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows quick ranges and keeps calendars hidden while a quick range is active', async () => {
    const today = new Date();
    setup({ alwaysShowCalendars: false, defaultValue: { start: today, end: today } });
    await open();
    expect(screen.getByRole('button', { name: 'Last 7 Days' })).toBeInTheDocument();
    expect(document.querySelector('[data-side="left"]')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Custom Range' }));
    expect(document.querySelector('[data-side="left"]')).not.toBeNull();
    expect(document.querySelector('[data-side="right"]')).not.toBeNull();
  });

  it('shows the calendars next to the quick ranges by default', async () => {
    setup();
    await open();
    expect(document.querySelector('[data-side="left"]')).not.toBeNull();
  });

  it('commits a quick range on Apply', async () => {
    const onChange = jest.fn();
    setup({ onChange });
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Today' }));
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const { start, end } = onChange.mock.calls[0][0];
    expect(start).toBeInstanceOf(Date);
    expect(end).toBeInstanceOf(Date);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('picks a custom range from the calendars and enables Apply only when both ends are set', async () => {
    const onChange = jest.fn();
    setup({ ranges: [], defaultValue: { start: base, end: null }, onChange });
    await open();
    const apply = screen.getByRole('button', { name: 'Apply' });
    await userEvent.click(dayIn('left', '2026-06-10'));
    expect(apply).toBeDisabled();
    await userEvent.click(dayIn('left', '2026-06-20'));
    expect(apply).toBeEnabled();
    await userEvent.click(apply);
    const { start, end } = onChange.mock.calls[0][0];
    expect([start.getDate(), end.getDate()]).toEqual([10, 20]);
    expect(screen.getByPlaceholderText('Select date range')).toHaveValue('06/10/2026 - 06/20/2026');
  });

  it('auto applies on the second click', async () => {
    const onChange = jest.fn();
    setup({ ranges: [], autoApply: true, defaultValue: { start: base, end: base }, onChange });
    await open();
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    await userEvent.click(dayIn('left', '2026-06-03'));
    await userEvent.click(dayIn('left', '2026-06-09'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('cancel closes without committing', async () => {
    const onChange = jest.fn();
    const onCancel = jest.fn();
    setup({ showCancel: true, onChange, onCancel });
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Last 7 Days' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('clears the value with the Clear button', async () => {
    const onChange = jest.fn();
    setup({ showClearButton: true, defaultValue: { start: base, end: base }, onChange });
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith({ start: null, end: null });
    expect(screen.getByPlaceholderText('Select date range')).toHaveValue('');
  });

  it('disables dates outside minDate and maxDate', async () => {
    setup({ ranges: [], minDate: new Date(2026, 5, 10), maxDate: new Date(2026, 5, 20), defaultValue: { start: base, end: base } });
    await open();
    expect(dayIn('left', '2026-06-09')).toBeDisabled();
    expect(dayIn('left', '2026-06-21')).toBeDisabled();
    expect(dayIn('left', '2026-06-15')).toBeEnabled();
  });

  it('selects a single date', async () => {
    const onChange = jest.fn();
    setup({ singleDatePicker: true, autoApply: true, defaultValue: { start: base, end: null }, onChange });
    await open();
    expect(document.querySelector('[data-side="right"]')).toBeNull();
    await userEvent.click(dayIn('left', '2026-06-18'));
    expect(onChange.mock.calls[0][0].start.getDate()).toBe(18);
    expect(onChange.mock.calls[0][0].end).toBeNull();
  });

  it('edits the time with the time selectors', async () => {
    const onChange = jest.fn();
    setup({ ranges: [], timePicker: true, defaultValue: { start: base, end: new Date(2026, 5, 20, 10, 0) }, onChange });
    await open();
    const choose = async (label: string, option: string) => {
      await userEvent.click(screen.getByRole('combobox', { name: label }));
      await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: option }));
    };
    await choose('Start time hour', '08');
    await choose('End time minute', '30');
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    const { start, end } = onChange.mock.calls[0][0];
    expect(start.getHours()).toBe(8);
    expect(end.getMinutes()).toBe(30);
  });

  it('stays open when a time list opens under the pointer', async () => {
    setup({ ranges: [], timePicker: true, defaultValue: { start: base, end: base } });
    await open();
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Start time hour' }));
    fireEvent.click(document.body);
    expect(screen.getByRole('dialog', { hidden: true })).toBeInTheDocument();
  });

  it('disables days beyond maxSpan once the start is picked', async () => {
    setup({ ranges: [], maxSpan: 3, defaultValue: { start: base, end: base } });
    await open();
    await userEvent.click(dayIn('left', '2026-06-10'));
    expect(dayIn('left', '2026-06-12')).toBeEnabled();
    expect(dayIn('left', '2026-06-13')).toBeDisabled();
    expect(dayIn('left', '2026-06-09')).toBeEnabled();
  });

  it('disables days short of minSpan and skips short presets', async () => {
    setup({ minSpan: 3, defaultValue: { start: base, end: base } });
    await open();
    expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Last 7 Days' })).toBeInTheDocument();
    await userEvent.click(dayIn('left', '2026-06-10'));
    expect(dayIn('left', '2026-06-10')).toBeEnabled();
    expect(dayIn('left', '2026-06-11')).toBeDisabled();
    expect(dayIn('left', '2026-06-12')).toBeEnabled();
    await userEvent.click(dayIn('left', '2026-06-10'));
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  });

  it('disables the days isInvalidDate rejects', async () => {
    setup({ ranges: [], isInvalidDate: (date) => date.getDay() % 6 === 0, defaultValue: { start: base, end: base } });
    await open();
    expect(dayIn('left', '2026-06-13')).toBeDisabled();
    expect(dayIn('left', '2026-06-14')).toBeDisabled();
    expect(dayIn('left', '2026-06-12')).toBeEnabled();
  });

  it('rejects a typed range longer than maxSpan', async () => {
    const onChange = jest.fn();
    setup({ maxSpan: 3, onChange });
    await userEvent.type(screen.getByPlaceholderText('Select date range'), '03/01/2026 - 03/09/2026{Enter}');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('translates the built-in texts with labels', async () => {
    setup({ labels: { quickSelect: 'Schnellwahl', presets: { today: 'Heute' }, previousMonth: 'Voriger Monat' }, defaultValue: { start: base, end: base } });
    await open();
    expect(screen.getByText('Schnellwahl')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Heute' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voriger Monat' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yesterday' })).toBeInTheDocument();
  });

  it('accepts a typed range', async () => {
    const onChange = jest.fn();
    setup({ onChange });
    const input = screen.getByPlaceholderText('Select date range');
    await userEvent.type(input, '03/01/2026 - 03/05/2026{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].start.getMonth()).toBe(2);
  });

  it('shows week numbers and month dropdowns when asked', async () => {
    setup({ ranges: [], showWeekNumbers: true, showDropdowns: true, defaultValue: { start: base, end: base } });
    await open();
    expect(within(document.querySelector('[data-side="left"]') as HTMLElement).getAllByRole('rowheader').length).toBe(6);
    expect(screen.getAllByRole('button', { name: /choose month/ }).length).toBe(2);
    expect(screen.getAllByRole('button', { name: /choose year/ }).length).toBe(2);
  });

  it('picks a year from the scrollable year list inside the panel', async () => {
    setup({ ranges: [], showDropdowns: true, defaultValue: { start: base, end: base } });
    await open();
    await userEvent.click(screen.getAllByRole('button', { name: '2026, choose year' })[0]);
    const list = screen.getByRole('group', { name: 'Years' });
    await userEvent.click(within(list).getByRole('button', { name: '2030' }));
    expect(screen.getByRole('grid', { name: /June 2030/ })).toBeInTheDocument();
  });

  it('moves months with the arrows and keeps calendars linked', async () => {
    setup({ ranges: [], defaultValue: { start: base, end: base } });
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('grid', { name: /July 2026/ })).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: /August 2026/ })).toBeInTheDocument();
  });

  it('shows each date once and leaves other-month cells empty', async () => {
    setup({ ranges: [], defaultValue: { start: base, end: base } });
    await open();
    const keys = Array.from(document.querySelectorAll('[data-date]')).map((el) => el.getAttribute('data-date'));
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toHaveLength(30 + 31);
  });

  it('picks a month from the month view', async () => {
    setup({ ranges: [], defaultValue: { start: base, end: base } });
    await open();
    await userEvent.click(screen.getByRole('button', { name: /June 2026, choose month/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Next year' }));
    expect(screen.getByText('2027')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'March 2027' }));
    expect(screen.getByRole('grid', { name: /March 2027/ })).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: /April 2027/ })).toBeInTheDocument();
  });

  it('shows the selected quick range in the calendars', async () => {
    setup({ ranges: [{ label: 'June', range: [new Date(2026, 5, 1), new Date(2026, 5, 30)] }] });
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'June' }));
    expect(dayIn('left', '2026-06-01')).toHaveClass('rds-date-range-picker__day--start');
    expect(dayIn('left', '2026-06-30')).toHaveClass('rds-date-range-picker__day--end');
  });

  it('renders inline without a field', () => {
    setup({ inline: true, ranges: [] });
    expect(screen.queryByPlaceholderText('Select date range')).not.toBeInTheDocument();
    expect(document.querySelector('[data-side="left"]')).not.toBeNull();
  });

  it('has no axe violations when open', async () => {
    const { container } = setup({ label: 'Range', showCancel: true });
    await open();
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
    expect(container).toBeInTheDocument();
  });
});
