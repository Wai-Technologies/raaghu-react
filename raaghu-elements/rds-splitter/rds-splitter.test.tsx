import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import '@testing-library/jest-dom';
import { axe, toHaveNoViolations } from 'jest-axe';
import RdsSplitter, { RdsSplitterPanel } from './rds-splitter';

expect.extend(toHaveNoViolations);

jest.mock('./rds-splitter.scss', () => ({}));

const renderWithTheme = (ui: React.ReactElement) => {
  const theme = createTheme();
  return render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
};

describe('RdsSplitter', () => {
  it('has correct displayName', () => {
    expect(RdsSplitter.displayName).toBe('RdsSplitter');
    expect(RdsSplitterPanel.displayName).toBe('RdsSplitterPanel');
  });

  it('renders without crashing when given no children (SSR safety)', () => {
    const { container } = renderWithTheme(<RdsSplitter />);
    expect(container.querySelector('.rds-splitter')).toBeInTheDocument();
  });

  it('renders horizontal panels and separator with ARIA attributes', () => {
    renderWithTheme(
      <RdsSplitter>
        <RdsSplitterPanel defaultSize={40}>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={60}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );

    expect(screen.getByText('Left')).toBeInTheDocument();
    expect(screen.getByText('Right')).toBeInTheDocument();
    const separator = screen.getByRole('separator');
    expect(separator).toHaveAttribute('aria-valuenow', '40');
    expect(separator).toHaveAttribute('aria-orientation', 'vertical');
    expect(document.querySelector('.rds-splitter__handle')).toBeInTheDocument();
  });

  it('renders vertical orientation with horizontal separator aria', () => {
    renderWithTheme(
      <RdsSplitter orientation="vertical">
        <RdsSplitterPanel defaultSize={50}>Top</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={50}>Bottom</RdsSplitterPanel>
      </RdsSplitter>,
    );

    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('resizes panels with keyboard arrow keys and calls onResize / onResizeEnd', () => {
    const onResize = jest.fn();
    const onResizeEnd = jest.fn();

    renderWithTheme(
      <RdsSplitter onResize={onResize} onResizeEnd={onResizeEnd}>
        <RdsSplitterPanel defaultSize={50} min={20} max={80}>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={50}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );

    const separator = screen.getByRole('separator');
    fireEvent.keyDown(separator, { key: 'ArrowRight' });

    expect(onResize).toHaveBeenCalledWith([55, 45]);
    expect(onResizeEnd).toHaveBeenCalledWith([55, 45]);
    expect(separator).toHaveAttribute('aria-valuenow', '55');
  });

  it('respects min and max when resizing with keyboard', () => {
    const onResize = jest.fn();
    renderWithTheme(
      <RdsSplitter onResize={onResize}>
        <RdsSplitterPanel defaultSize={25} min={20} max={40}>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={75} min={30}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );

    const separator = screen.getByRole('separator');
    fireEvent.keyDown(separator, { key: 'Home' });
    expect(onResize).toHaveBeenLastCalledWith([20, 80]);
  });

  it('collapses and expands collapsible panels', () => {
    const onResize = jest.fn();
    renderWithTheme(
      <RdsSplitter onResize={onResize}>
        <RdsSplitterPanel defaultSize={40} collapsible>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={60}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );

    const collapseBtn = screen.getByRole('button', { name: 'Collapse panel 1' });
    fireEvent.click(collapseBtn);
    expect(onResize).toHaveBeenLastCalledWith([0, 100]);

    const expandBtn = screen.getByRole('button', { name: 'Expand panel 1' });
    fireEvent.click(expandBtn);
    expect(onResize).toHaveBeenLastCalledWith([40, 60]);
  });

  it('does not resize when disabled', () => {
    const onResize = jest.fn();
    renderWithTheme(
      <RdsSplitter disabled onResize={onResize}>
        <RdsSplitterPanel defaultSize={50}>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={50}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );

    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
    expect(onResize).not.toHaveBeenCalled();
  });

  it('has no axe accessibility violations', async () => {
    const { container } = renderWithTheme(
      <RdsSplitter>
        <RdsSplitterPanel defaultSize={50} collapsible>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={50}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
