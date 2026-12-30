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

  describe('pointer dragging', () => {
    const pointer = (target: Element | Window, type: string, clientX: number) =>
      fireEvent(target, new MouseEvent(type, { bubbles: true, cancelable: true, clientX }));

    const setup = () => {
      const onResize = jest.fn();
      const onResizeEnd = jest.fn();
      const utils = renderWithTheme(
        <RdsSplitter onResize={onResize} onResizeEnd={onResizeEnd}>
          <RdsSplitterPanel defaultSize={50}>Left</RdsSplitterPanel>
          <RdsSplitterPanel defaultSize={50}>Right</RdsSplitterPanel>
        </RdsSplitter>,
      );
      const root = utils.container.querySelector('.rds-splitter') as HTMLElement;
      root.getBoundingClientRect = () => ({ width: 100, height: 100 }) as DOMRect;
      const wrap = utils.container.querySelector('.rds-splitter__bar-wrap') as HTMLElement;
      return { ...utils, root, wrap, onResize, onResizeEnd };
    };

    it('starts dragging from the whole bar wrap', () => {
      const { wrap, onResize, onResizeEnd } = setup();
      pointer(wrap, 'pointerdown', 50);
      pointer(window, 'pointermove', 60);
      pointer(window, 'pointerup', 60);
      expect(onResize).toHaveBeenLastCalledWith([60, 40]);
      expect(onResizeEnd).toHaveBeenCalledWith([60, 40]);
    });

    it('ends dragging on pointercancel', () => {
      const { root, wrap, onResize, onResizeEnd } = setup();
      pointer(wrap, 'pointerdown', 50);
      pointer(window, 'pointermove', 60);
      pointer(window, 'pointercancel', 60);
      expect(onResizeEnd).toHaveBeenCalledWith([60, 40]);
      expect(root).not.toHaveClass('rds-splitter--dragging');
      pointer(window, 'pointermove', 70);
      expect(onResize).toHaveBeenCalledTimes(1);
    });

    it('removes window listeners on unmount', () => {
      const { wrap, onResize, onResizeEnd, unmount } = setup();
      pointer(wrap, 'pointerdown', 50);
      unmount();
      pointer(window, 'pointermove', 60);
      pointer(window, 'pointerup', 60);
      expect(onResize).not.toHaveBeenCalled();
      expect(onResizeEnd).not.toHaveBeenCalled();
    });
  });

  it('disables collapse buttons when disabled', () => {
    renderWithTheme(
      <RdsSplitter disabled>
        <RdsSplitterPanel defaultSize={50} collapsible>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={50}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );
    expect(screen.getByRole('button', { name: 'Collapse panel 1' })).toBeDisabled();
  });

  it('respects the sibling max when collapsing and restores on expand', () => {
    const onResize = jest.fn();
    renderWithTheme(
      <RdsSplitter onResize={onResize}>
        <RdsSplitterPanel defaultSize={50} collapsible>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={50} max={70}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Collapse panel 1' }));
    expect(onResize).toHaveBeenLastCalledWith([30, 70]);
    fireEvent.click(screen.getByRole('button', { name: 'Expand panel 1' }));
    expect(onResize).toHaveBeenLastCalledWith([50, 50]);
  });

  it('spreads collapsed space to other panels when the sibling is at max', () => {
    const onResize = jest.fn();
    renderWithTheme(
      <RdsSplitter onResize={onResize}>
        <RdsSplitterPanel defaultSize={30} collapsible>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={40} max={50}>Center</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={30}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Collapse panel 1' }));
    expect(onResize).toHaveBeenLastCalledWith([0, 50, 50]);
  });

  it('respects min and max when expanding', () => {
    const onResize = jest.fn();
    renderWithTheme(
      <RdsSplitter onResize={onResize}>
        <RdsSplitterPanel size={0} max={20} collapsible>Left</RdsSplitterPanel>
        <RdsSplitterPanel min={50}>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Expand panel 1' }));
    expect(onResize).toHaveBeenLastCalledWith([20, 80]);
  });

  it('recalculates sizes when the panel count changes', () => {
    const theme = createTheme();
    const ui = (count: number) => (
      <ThemeProvider theme={theme}>
        <RdsSplitter>
          {Array.from({ length: count }, (_, i) => (
            <RdsSplitterPanel key={i}>Panel {i}</RdsSplitterPanel>
          ))}
        </RdsSplitter>
      </ThemeProvider>
    );
    const { container, rerender } = render(ui(2));
    rerender(ui(3));
    const bases = Array.from(container.querySelectorAll<HTMLElement>('.rds-splitter__slot')).map((slot) =>
      parseFloat(slot.style.flexGrow),
    );
    expect(bases).toHaveLength(3);
    bases.forEach((basis) => expect(basis).toBeCloseTo(100 / 3));
  });

  it('hands the space back to a collapsed sibling when no other panel is open', () => {
    const onResize = jest.fn();
    renderWithTheme(
      <RdsSplitter onResize={onResize}>
        <RdsSplitterPanel defaultSize={40} collapsible>Left</RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={60} collapsible>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Collapse panel 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Collapse panel 2' }));
    expect(onResize).toHaveBeenLastCalledWith([100, 0]);
    fireEvent.click(screen.getByRole('button', { name: 'Expand panel 2' }));
    expect(onResize).toHaveBeenLastCalledWith([0, 100]);
  });

  it('keeps a controlled size as the source of truth', () => {
    const onResize = jest.fn();
    renderWithTheme(
      <RdsSplitter onResize={onResize}>
        <RdsSplitterPanel size={40}>Left</RdsSplitterPanel>
        <RdsSplitterPanel>Right</RdsSplitterPanel>
      </RdsSplitter>,
    );
    const separator = screen.getByRole('separator');
    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(onResize).toHaveBeenLastCalledWith([45, 55]);
    expect(separator).toHaveAttribute('aria-valuenow', '40');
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
