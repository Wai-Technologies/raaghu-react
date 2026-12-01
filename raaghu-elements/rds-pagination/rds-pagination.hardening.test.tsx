import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import RdsPagination from './rds-pagination';
import { calculateTotalPages, generateLegendText } from './rds-pagination.helpers';

jest.mock('./rds-pagination.scss', () => ({}));

// Uses the real helpers (the main test file mocks them).

const choosePageSize = (size: number, container: HTMLElement = document.body) => {
  fireEvent.mouseDown(within(container).getByRole('combobox'));
  fireEvent.click(screen.getByRole('option', { name: String(size) }));
};

describe('RdsPagination hardening', () => {
  describe('EL-RX-12 page size / page clamping', () => {
    it('updates the page-size dropdown when uncontrolled even if onPageSizeChange is passed', () => {
      const onPageSizeChange = jest.fn();
      render(<RdsPagination totalPages={100} showDropdown onPageSizeChange={onPageSizeChange} />);
      choosePageSize(50);
      expect(onPageSizeChange).toHaveBeenCalledWith(50);
      expect(screen.getByRole('combobox')).toHaveTextContent('50');
    });

    it('keeps a controlled pageSize authoritative', () => {
      const onPageSizeChange = jest.fn();
      render(<RdsPagination totalPages={100} showDropdown pageSize={10} onPageSizeChange={onPageSizeChange} />);
      choosePageSize(50);
      expect(onPageSizeChange).toHaveBeenCalledWith(50);
      expect(screen.getByRole('combobox')).toHaveTextContent('10');
    });

    it('clamps the current page when a larger page size shrinks the page count', () => {
      render(<RdsPagination totalPages={100} showDropdown />);
      fireEvent.click(screen.getByRole('button', { name: 'Go to page 10' }));
      expect(screen.getByRole('button', { name: 'page 10' })).toHaveAttribute('aria-current', 'page');
      choosePageSize(50);
      expect(screen.getByRole('button', { name: 'page 2' })).toHaveAttribute('aria-current', 'page');
    });

    it('clamps an out-of-range controlled page', () => {
      render(<RdsPagination count={5} page={9} />);
      expect(screen.getByRole('button', { name: 'page 5' })).toHaveAttribute('aria-current', 'page');
    });
  });

  describe('EL-RX-13 unique ids', () => {
    it('gives each instance its own page-size label id', () => {
      const { container } = render(
        <>
          <RdsPagination totalPages={100} showDropdown />
          <RdsPagination totalPages={100} showDropdown />
        </>
      );
      const labels = Array.from(container.querySelectorAll('label'));
      expect(labels).toHaveLength(2);
      expect(labels[0].id).not.toBe('');
      expect(labels[0].id).not.toBe(labels[1].id);
      const comboboxes = screen.getAllByRole('combobox');
      expect(comboboxes[0]).toHaveAttribute('aria-labelledby', expect.stringContaining(labels[0].id));
      expect(comboboxes[1]).toHaveAttribute('aria-labelledby', expect.stringContaining(labels[1].id));
    });
  });

  describe('EL-RX-14 real events', () => {
    it('passes a real SyntheticEvent to onChange from the Prev/Next buttons', () => {
      const onChange = jest.fn((event: React.ChangeEvent<unknown>) => event.preventDefault());
      render(<RdsPagination paginationStyle="Style 10" count={5} onChange={onChange} />);
      const [, next] = screen.getAllByRole('button');
      expect(() => fireEvent.click(next)).not.toThrow();
      expect(onChange).toHaveBeenCalledTimes(1);
      const [event, value] = onChange.mock.calls[0] as unknown as [React.SyntheticEvent, number];
      expect(typeof event.preventDefault).toBe('function');
      expect(event.nativeEvent).toBeDefined();
      expect(value).toBe(2);
    });
  });

  describe('EDGE-06 empty data / page size', () => {
    it('reports 0 records for empty data', () => {
      expect(calculateTotalPages(0, undefined, 10)).toEqual({ totalPagesCalc: 1, totalRecords: 0 });
      expect(calculateTotalPages(undefined, 0, 10)).toEqual({ totalPagesCalc: 1, totalRecords: 0 });
      expect(generateLegendText('{current} of {total} items', 1, 10, 0, 1)).toBe('0 of 0 items');
    });

    it('never produces Infinity pages for pageSize <= 0', () => {
      const { totalPagesCalc } = calculateTotalPages(undefined, 25, 0);
      expect(Number.isFinite(totalPagesCalc)).toBe(true);
      expect(totalPagesCalc).toBe(25);
      expect(generateLegendText('{current} of {total}', 1, 0, 25, 25)).toBe('1-1 of 25');
    });

    it('renders "0 of 0 items" in the legend for empty data', () => {
      render(<RdsPagination count={0} showLegend />);
      expect(screen.getByText('0 of 0 items')).toBeInTheDocument();
    });

    it('keeps existing results for non-empty data', () => {
      expect(calculateTotalPages(50, undefined, 10)).toEqual({ totalPagesCalc: 50, totalRecords: 500 });
      expect(calculateTotalPages(undefined, 123, 10)).toEqual({ totalPagesCalc: 13, totalRecords: 123 });
    });
  });
});
