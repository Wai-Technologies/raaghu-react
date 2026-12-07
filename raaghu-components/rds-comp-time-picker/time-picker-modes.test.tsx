import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CompactTimePicker } from './time-picker-modes';

describe('CompactTimePicker labels', () => {
  it('labels the three selects with unique ids', () => {
    render(
      <CompactTimePicker
        tempHour={12}
        setTempHour={jest.fn()}
        tempMinute={0}
        setTempMinute={jest.fn()}
        tempPeriod="AM"
        setTempPeriod={jest.fn()}
      />
    );
    const ids = ['Hour', 'Minute', 'AM/PM'].map((l) => screen.getByLabelText(l).id);
    expect(new Set(ids).size).toBe(3);
  });
});
