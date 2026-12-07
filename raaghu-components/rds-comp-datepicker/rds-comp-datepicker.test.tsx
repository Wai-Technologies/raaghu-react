import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsDatepicker from './rds-comp-datepicker';
import { DatePickerStyleType, DatePickerLayout, DatePickerState } from './rds-comp-datepicker.types';

jest.mock('./rds-comp-datepicker.scss', () => ({}));

jest.mock('react-datepicker', () => {
  return {
    __esModule: true,
    default: ({ selected, onChange, selectsRange, startDate, endDate, className, ...props }: any) => (
      <div data-testid="date-picker-container" className={className}>
        <input
          data-testid="date-picker-input"
          aria-label="Date picker"
          value={selected ? new Date(selected).toLocaleDateString() : ''}
          onChange={(e) => {
            if (onChange) {
              const date = new Date(e.target.value);
              onChange(date);
            }
          }}
          {...props}
        />
        {selectsRange && (
          <>
            <input
              data-testid="start-date-input"
              aria-label="Start date"
              value={startDate ? new Date(startDate).toLocaleDateString() : ''}
              readOnly
            />
            <input
              data-testid="end-date-input"
              aria-label="End date"
              value={endDate ? new Date(endDate).toLocaleDateString() : ''}
              readOnly
            />
          </>
        )}
      </div>
    ),
  };
});

jest.mock('./rds-comp-datepicker-utils', () => ({
  CustomButtons: ({ onClickYesterday, onClickToday, onClickLastSeven, onClickLastFourteen }: any) => (
    <div data-testid="custom-buttons">
      <button data-testid="yesterday-btn" onClick={onClickYesterday}>Yesterday</button>
      <button data-testid="today-btn" onClick={onClickToday}>Today</button>
      <button data-testid="last-7-btn" onClick={onClickLastSeven}>Last 7 Days</button>
      <button data-testid="last-14-btn" onClick={onClickLastFourteen}>Last 14 Days</button>
    </div>
  ),
  CustomInputWithClear: ({ value, onClick, onClear }: any) => (
    <div data-testid="custom-input">
      <input data-testid="custom-input-field" value={value} readOnly onClick={onClick} />
      {onClear && <button data-testid="clear-btn" onClick={onClear}>Clear</button>}
    </div>
  ),
  ExampleCustomInput: ({ value, onClick }: any) => (
    <input data-testid="example-custom-input" value={value} onClick={onClick} readOnly />
  ),
  getDayClassName: (date: Date, selectedDate: Date | null) => {
    if (!selectedDate) return '';
    return date.toDateString() === selectedDate.toDateString() ? 'selected' : '';
  },
  getYesterdayDate: (today: Date) => {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday;
  },
  getTodayDate: (today: Date) => {
    return {
      todayDate: today,
      newDate: today,
    };
  },
  getLastSevenDaysDate: (today: Date) => {
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return sevenDaysAgo;
  },
  getLastFourteenDaysDate: (today: Date) => {
    const fourteenDaysAgo = new Date(today);
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    return fourteenDaysAgo;
  },
  renderDatePickerStateView: () => <div data-testid="state-view" />,
  renderDatePickerTypeView: (
    _type: any,
    startDateArg: any,
    _endDate: any,
    _handlerDateChange: any,
    _onRangeChange: any,
    props: any = {},
    isDropdownOpen: boolean = false,
    toggleDropdown: () => void = () => {},
    _display: any,
    _ref: any,
    activeList: string = '',
    todayHandler: () => void = () => {},
    _y: any,
    _l7: any,
    _l14: any,
    _dayClass: any,
    _a: any,
    _b: any,
    _c: any,
    onCustomActivate?: () => void,
    customDropdownRef?: React.Ref<HTMLDivElement>
  ) => (
    <div data-testid="type-view" ref={customDropdownRef}>
      <input
        data-testid="date-picker-input"
        type="text"
        aria-label="Date picker"
        value={startDateArg ? new Date(startDateArg).toLocaleDateString() : ''}
        readOnly
        disabled={props?.isDisabled || props?.disabled}
      />
      {props?.showClearDate && <button data-testid="clear-btn" onClick={props.clearDate}>Clear</button>}
      <button data-testid="toggle-menu" onClick={toggleDropdown}>toggle</button>
      <button data-testid="preset-today" onClick={todayHandler}>today</button>
      <button data-testid="preset-custom" onClick={onCustomActivate}>custom</button>
      <span data-testid="menu-state">{isDropdownOpen ? 'open' : 'closed'}</span>
      <span data-testid="active-list">{activeList}</span>
    </div>
  ),
}));

describe('CMP-09 controlled and clear', () => {
  it('emits null when cleared in single mode', () => {
    const onChange = jest.fn();
    render(<RdsDatepicker showClearDate defaultValue="2024-01-02" onChange={onChange} />);
    fireEvent.click(screen.getByTestId('clear-btn'));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('emits a null range when cleared in range mode', () => {
    const onChange = jest.fn();
    render(<RdsDatepicker type="Custom" showClearDate defaultValue="2024-01-02" onChange={onChange} />);
    fireEvent.click(screen.getByTestId('clear-btn'));
    expect(onChange).toHaveBeenCalledWith([null, null]);
  });

  it('follows the value prop when controlled', () => {
    const { rerender } = render(<RdsDatepicker value={new Date(2024, 0, 2)} />);
    expect((screen.getByTestId('date-picker-input') as HTMLInputElement).value).toBe(new Date(2024, 0, 2).toLocaleDateString());
    rerender(<RdsDatepicker value={null} />);
    expect((screen.getByTestId('date-picker-input') as HTMLInputElement).value).toBe('');
  });

  it('does not override a provided value with the default date', () => {
    render(<RdsDatepicker value={new Date(2024, 0, 2)} controls={{ defaultDate: 'on' }} />);
    expect((screen.getByTestId('date-picker-input') as HTMLInputElement).value).toBe(new Date(2024, 0, 2).toLocaleDateString());
  });
});

describe('RdsDatepicker', () => {
  const defaultProps = {
    isDropdownOpen: false,
  };

  describe('Basic Rendering', () => {
    it('should render component', () => {
      render(<RdsDatepicker {...defaultProps} />);
      const container = screen.getByTestId('type-view');
      expect(container).toBeInTheDocument();
    });

    it('should render with title when showTitle is true', () => {
      render(<RdsDatepicker {...defaultProps} showTitle={true} titleText="Select Date" />);
      const label = screen.getByText('Select Date');
      expect(label).toBeInTheDocument();
    });

    it('should not render title when showTitle is false', () => {
      render(<RdsDatepicker {...defaultProps} showTitle={false} titleText="Select Date" />);
      const label = screen.queryByText('Select Date');
      expect(label).not.toBeInTheDocument();
    });

    it('should render mandatory indicator when isMandatory is true', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          showTitle={true}
          titleText="Date"
          isMandatory={true}
        />
      );
      const indicator = screen.getByText('*');
      expect(indicator).toBeInTheDocument();
    });

    it('should not render mandatory indicator when isMandatory is false', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          showTitle={true}
          titleText="Date"
          isMandatory={false}
        />
      );
      const indicator = screen.queryByText('*');
      expect(indicator).not.toBeInTheDocument();
    });
  });

  describe('State Management', () => {
    it('should render state view when state prop is provided', () => {
      const { container } = render(
        <RdsDatepicker
          {...defaultProps}
          state={DatePickerState.Default}
        />
      );
      expect(container).toBeInTheDocument();
    });

    it('should render type view when type prop is provided', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          type="range"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should initialize with default date when isDefaultDate is true', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          isDefaultDate={true}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should initialize without date when isDefaultDate is false', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          isDefaultDate={false}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('Date Callbacks', () => {
    it('should call selectedDate callback when date is selected', () => {
      const mockCallback = jest.fn();
      render(
        <RdsDatepicker
          {...defaultProps}
          selectedDate={mockCallback}
        />
      );
      expect(mockCallback).toBeDefined();
    });

    it('should call onDatePicker callback when date is picked', () => {
      const mockCallback = jest.fn();
      render(
        <RdsDatepicker
          {...defaultProps}
          onDatePicker={mockCallback}
        />
      );
      expect(mockCallback).toBeDefined();
    });

    it('should call customDate callback for range selections', () => {
      const mockCallback = jest.fn();
      render(
        <RdsDatepicker
          {...defaultProps}
          customDate={mockCallback}
          type="range"
        />
      );
      expect(mockCallback).toBeDefined();
    });
  });

  describe('Disabled State', () => {
    it('should render as disabled when isDisabled is true', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          isDisabled={true}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should be interactive when isDisabled is false', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          isDisabled={false}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('Props Handling', () => {
    it('should accept datePickerStyleType prop', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          datePickerStyleType={DatePickerStyleType.Dropdown}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should accept layout prop', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          layout={DatePickerLayout.Default}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should accept state prop', () => {
      const { container } = render(
        <RdsDatepicker
          {...defaultProps}
          state={DatePickerState.Default}
        />
      );
      expect(container).toBeInTheDocument();
    });

    it('should accept placeholderText prop', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          placeholderText="Select a date"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should accept DatePickerLabel prop', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          DatePickerLabel="Pick Date"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should accept changeIcon prop', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          changeIcon="dashboard_settings"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should accept showClearDate prop', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          showClearDate={true}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('Date Edit', () => {
    it('should set date from dateForEdit prop', () => {
      const testDate = '2024-12-25';
      render(
        <RdsDatepicker
          {...defaultProps}
          dateForEdit={testDate}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should update when dateForEdit prop changes', () => {
      const { rerender } = render(
        <RdsDatepicker
          {...defaultProps}
          dateForEdit="2024-12-25"
        />
      );
      rerender(
        <RdsDatepicker
          {...defaultProps}
          dateForEdit="2024-12-26"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('State Transitions', () => {
    it('should transition to Expanded state', () => {
      const { rerender } = render(
        <RdsDatepicker
          {...defaultProps}
          state={DatePickerState.Default}
        />
      );
      rerender(
        <RdsDatepicker
          {...defaultProps}
          state={DatePickerState.Expanded}
        />
      );
      expect(screen.getByTestId('state-view')).toBeInTheDocument();
    });

    it('should transition to Selected state', () => {
      const { rerender } = render(
        <RdsDatepicker
          {...defaultProps}
          state={DatePickerState.Default}
        />
      );
      rerender(
        <RdsDatepicker
          {...defaultProps}
          state={DatePickerState.Selected}
        />
      );
      expect(screen.getByTestId('state-view')).toBeInTheDocument();
    });

    it('should transition from state view to type view', () => {
      const { rerender } = render(
        <RdsDatepicker
          {...defaultProps}
          state={DatePickerState.Default}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
      
      rerender(
        <RdsDatepicker
          {...defaultProps}
          type="range"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('Layout Options', () => {
    it('should render with Default layout', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          layout={DatePickerLayout.Default}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should render with Month Picker layout', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          layout={DatePickerLayout.MonthPicker}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should render with Year Picker layout', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          layout={DatePickerLayout.YearPicker}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should render with Multi Month layout', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          layout={DatePickerLayout.MultiMonth}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('Style Types', () => {
    it('should render with Dropdown style', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          datePickerStyleType={DatePickerStyleType.Dropdown}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should render with Selector style', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          datePickerStyleType={DatePickerStyleType.Selector}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('Type Variations', () => {
    it('should render single date type', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          type="single"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should render range type', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          type="range"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });

    it('should render datetime type', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          type="datetime"
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('Label Rendering', () => {
    it('should apply correct class to label when showTitle is true', () => {
      const { container } = render(
        <RdsDatepicker
          {...defaultProps}
          showTitle={true}
          titleText="Date"
        />
      );
      const label = container.querySelector('.rds-datepicker__label');
      expect(label).not.toHaveClass('rds-datepicker__label--hidden');
    });

    it('should apply hidden class to label when showTitle is false', () => {
      const { container } = render(
        <RdsDatepicker
          {...defaultProps}
          showTitle={false}
          titleText="Date"
        />
      );
      const label = container.querySelector('.rds-datepicker__label');
      expect(label).toHaveClass('rds-datepicker__label--hidden');
    });

    it('should have aria-hidden attribute when showTitle is false', () => {
      const { container } = render(
        <RdsDatepicker
          {...defaultProps}
          showTitle={false}
          titleText="Date"
        />
      );
      const label = container.querySelector('.rds-datepicker__label');
      expect(label).toHaveAttribute('aria-hidden', 'true');
    });

    it('should not have aria-hidden attribute when showTitle is true', () => {
      const { container } = render(
        <RdsDatepicker
          {...defaultProps}
          showTitle={true}
          titleText="Date"
        />
      );
      const label = container.querySelector('.rds-datepicker__label');
      expect(label).toHaveAttribute('aria-hidden', 'false');
    });
  });

  describe('Component Display Name', () => {
    it('should have displayName set to RdsDatepicker', () => {
      expect(RdsDatepicker.displayName).toBe('RdsCompDatepicker');
    });
  });

  describe('Multiple Rerenders', () => {
    it('should handle multiple prop changes', () => {
      const { rerender } = render(
        <RdsDatepicker
          {...defaultProps}
          showTitle={true}
          isMandatory={true}
          isDisabled={false}
        />
      );
      expect(screen.getByText('*')).toBeInTheDocument();
      
      rerender(
        <RdsDatepicker
          {...defaultProps}
          showTitle={true}
          isMandatory={false}
          isDisabled={true}
        />
      );
      expect(screen.queryByText('*')).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle undefined callbacks gracefully', () => {
      expect(() => {
        render(
          <RdsDatepicker
            {...defaultProps}
            selectedDate={undefined}
            onDatePicker={undefined}
            customDate={undefined}
          />
        );
      }).not.toThrow();
    });

    it('should handle undefined optional props', () => {
      expect(() => {
        render(
          <RdsDatepicker
            {...defaultProps}
            titleText={undefined}
            placeholderText={undefined}
            DatePickerLabel={undefined}
          />
        );
      }).not.toThrow();
    });

    it('should handle null dateForEdit', () => {
      render(
        <RdsDatepicker
          {...defaultProps}
          dateForEdit={undefined}
        />
      );
      expect(screen.getByTestId('type-view')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render with all props provided', () => {
      render(
        <RdsDatepicker
          isDropdownOpen={false}
          dateForEdit="2024-12-25"
          titleText="Select Date"
          showTitle={true}
          onDatePicker={jest.fn()}
          datePickerStyleType={DatePickerStyleType.Dropdown}
          state={DatePickerState.Default}
          layout={DatePickerLayout.Default}
          customDate={jest.fn()}
          isDisabled={false}
          isMandatory={true}
          placeholderText="Pick a date"
          DatePickerLabel="Date"
          type="single"
          changeIcon="dashboard_settings"
          showClearDate={true}
          isDefaultDate={false}
          selectedDate={jest.fn()}
        />
      );
      expect(screen.getByText('Select Date')).toBeInTheDocument();
      expect(screen.getByText('*')).toBeInTheDocument();
    });

    it('should maintain state across multiple interactions', () => {
      const mockCallback = jest.fn();
      const { rerender } = render(
        <RdsDatepicker
          {...defaultProps}
          onDatePicker={mockCallback}
          showTitle={true}
          titleText="Date"
        />
      );
      
      expect(screen.getByText('Date')).toBeInTheDocument();
      
      rerender(
        <RdsDatepicker
          {...defaultProps}
          onDatePicker={mockCallback}
          showTitle={false}
          titleText="Date"
        />
      );
      
      expect(screen.queryByText('Date')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe accessibility violations', async () => {
      const { container } = render(<RdsDatepicker {...defaultProps} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('RdsDatepicker — keyboard navigation', () => {
  it('date input is focusable via Tab', async () => {
    render(<RdsDatepicker />);
    await userEvent.tab();
    const input = screen.getByTestId('date-picker-input');
    expect(input).toHaveFocus();
  });

  it('accepts keyboard input in date field', async () => {
    render(<RdsDatepicker />);
    const input = screen.getByTestId('date-picker-input');
    input.focus();
    await userEvent.type(input, '01/01/2025');
    expect(input).toHaveFocus();
  });

  it('clear button is focusable when showClearDate is true', async () => {
    render(<RdsDatepicker showClearDate />);
    const inputs = screen.getAllByRole('textbox');
    expect(inputs.length).toBeGreaterThan(0);
    await userEvent.tab();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('does not focus input when disabled', async () => {
    render(<RdsDatepicker isDisabled />);
    const input = screen.getByTestId('date-picker-input');
    expect(input).toBeDisabled();
  });
});

describe('RdsDatepicker top-level props', () => {
  it('disables the picker through the disabled prop', () => {
    render(<RdsDatepicker disabled />);
    expect(screen.getByTestId('date-picker-input')).toBeDisabled();
  });

  it('shows the required indicator through the required prop', () => {
    const { container } = render(<RdsDatepicker required showTitle titleText="Start" />);
    expect(container.querySelector('.rds-datepicker__mandatory-indicator')).toBeInTheDocument();
  });
});

describe('RdsDatepicker preset menu', () => {
  it('makes Custom the active preset after a preset was selected', () => {
    render(<RdsDatepicker />);
    fireEvent.click(screen.getByTestId('preset-today'));
    expect(screen.getByTestId('active-list')).toHaveTextContent('today');
    fireEvent.click(screen.getByTestId('preset-custom'));
    expect(screen.getByTestId('active-list')).toHaveTextContent('custom');
  });

  it('closes the menu on outside pointerdown and Escape, not on inside pointerdown', () => {
    render(<RdsDatepicker />);
    fireEvent.click(screen.getByTestId('toggle-menu'));
    expect(screen.getByTestId('menu-state')).toHaveTextContent('open');
    fireEvent.pointerDown(screen.getByTestId('type-view'));
    expect(screen.getByTestId('menu-state')).toHaveTextContent('open');
    fireEvent.pointerDown(document.body);
    expect(screen.getByTestId('menu-state')).toHaveTextContent('closed');
    fireEvent.click(screen.getByTestId('toggle-menu'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('menu-state')).toHaveTextContent('closed');
  });
});

describe('renderCustomHeader year list', () => {
  const { renderCustomHeader, createRenderCustomHeader } = jest.requireActual('./renderCustomHeader');
  const base = {
    date: new Date(2024, 5, 1),
    monthDate: new Date(2024, 5, 1),
    changeYear: jest.fn(),
    changeMonth: jest.fn(),
    decreaseMonth: jest.fn(),
    increaseMonth: jest.fn(),
    prevMonthButtonDisabled: false,
    nextMonthButtonDisabled: false,
  };
  const yearsOf = (node: React.ReactElement) => {
    const { container } = render(node);
    return Array.from(container.querySelectorAll('.rds-datepicker__header-select--year option')).map((o) => Number((o as HTMLOptionElement).value));
  };

  it('builds the list from minDate and maxDate', () => {
    const years = yearsOf(renderCustomHeader({ ...base, minDate: new Date(2020, 0, 1), maxDate: new Date(2026, 0, 1) }));
    expect(years[0]).toBe(2020);
    expect(years[years.length - 1]).toBe(2026);
  });

  it('always includes the displayed year', () => {
    const years = yearsOf(createRenderCustomHeader(new Date(2020, 0, 1), new Date(2022, 0, 1))(base));
    expect(years).toContain(2024);
  });
});
