import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import '@testing-library/jest-dom';
import { axe, toHaveNoViolations } from 'jest-axe';
import RdsTieredMenu, { type RdsTieredMenuItem } from './rds-tiered-menu';

expect.extend(toHaveNoViolations);

jest.mock('./rds-tiered-menu.scss', () => ({}));

const renderWithTheme = (ui: React.ReactElement) => {
  const theme = createTheme();
  return render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
};

const sampleItems: RdsTieredMenuItem[] = [
  { id: 'doc', label: 'Document', groupLabel: true },
  { id: 'new', label: 'New file' },
  { id: 'disabled', label: 'Disabled item', disabled: true },
  { id: 'sep', separator: true },
  {
    id: 'import',
    label: 'Import',
    items: [
      { id: 'file', label: 'From file' },
      { id: 'cloud', label: 'From cloud' },
    ],
  },
];

describe('RdsTieredMenu', () => {
  it('renders inline menu items, group labels, separators, and disabled items', () => {
    renderWithTheme(<RdsTieredMenu items={sampleItems} />);
    expect(screen.getByText('Document')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'New file' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Disabled item' })).toBeDisabled();
    expect(screen.getByRole('separator')).toBeInTheDocument();
  });

  it('opens nested submenu on hover and invokes command or onClick alias on leaf click', () => {
    const command = jest.fn();
    const onClick = jest.fn();
    const onSelect = jest.fn();
    const items: RdsTieredMenuItem[] = [
      {
        id: 'import',
        label: 'Import',
        items: [
          { id: 'file', label: 'From file', command, onClick },
          { id: 'cloud', label: 'From cloud', onClick },
        ],
      },
    ];

    renderWithTheme(<RdsTieredMenu items={items} onSelect={onSelect} />);
    fireEvent.mouseEnter(screen.getByRole('menuitem', { name: 'Import' }).parentElement!);
    fireEvent.click(screen.getByRole('menuitem', { name: 'From file' }));
    expect(command).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledTimes(1);

    fireEvent.mouseEnter(screen.getByRole('menuitem', { name: 'Import' }).parentElement!);
    fireEvent.click(screen.getByRole('menuitem', { name: 'From cloud' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('supports popup mode with aria-controls, Escape, and outside click', () => {
    renderWithTheme(<RdsTieredMenu items={sampleItems} popup triggerLabel="Actions" />);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).not.toHaveAttribute('aria-controls');

    fireEvent.click(trigger);
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-controls', menu.id);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('supports controlled open and onOpenChange in popup mode', () => {
    const onOpenChange = jest.fn();
    const { rerender } = renderWithTheme(
      <RdsTieredMenu items={sampleItems} popup triggerLabel="Actions" open={false} onOpenChange={onOpenChange} />,
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    const theme = createTheme();
    rerender(
      <ThemeProvider theme={theme}>
        <RdsTieredMenu items={sampleItems} popup triggerLabel="Actions" open onOpenChange={onOpenChange} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('supports keyboard navigation: ArrowDown, ArrowUp, ArrowRight, ArrowLeft, Home, End, Enter, Escape', () => {
    const onSelect = jest.fn();
    renderWithTheme(<RdsTieredMenu items={sampleItems} onSelect={onSelect} />);

    const newFile = screen.getByRole('menuitem', { name: 'New file' });
    const importItem = screen.getByRole('menuitem', { name: 'Import' });

    newFile.focus();
    fireEvent.keyDown(newFile, { key: 'End' });
    expect(importItem).toHaveFocus();

    fireEvent.keyDown(importItem, { key: 'Home' });
    expect(newFile).toHaveFocus();

    fireEvent.keyDown(newFile, { key: 'ArrowDown' });
    expect(importItem).toHaveFocus();

    fireEvent.keyDown(importItem, { key: 'ArrowRight' });
    const fromFile = screen.getByRole('menuitem', { name: 'From file' });
    expect(fromFile).toHaveFocus();

    fireEvent.keyDown(fromFile, { key: 'ArrowLeft' });
    expect(screen.queryByRole('menuitem', { name: 'From file' })).not.toBeInTheDocument();
    expect(importItem).toHaveFocus();

    fireEvent.keyDown(importItem, { key: 'ArrowRight' });
    const fromFileAgain = screen.getByRole('menuitem', { name: 'From file' });
    fireEvent.keyDown(fromFileAgain, { key: 'Escape' });
    expect(screen.queryByRole('menuitem', { name: 'From file' })).not.toBeInTheDocument();
    expect(importItem).toHaveFocus();

    fireEvent.keyDown(importItem, { key: 'ArrowRight' });
    const fromFile3 = screen.getByRole('menuitem', { name: 'From file' });
    fireEvent.keyDown(fromFile3, { key: 'ArrowDown' });
    const fromCloud = screen.getByRole('menuitem', { name: 'From cloud' });
    expect(fromCloud).toHaveFocus();

    fireEvent.keyDown(fromCloud, { key: 'ArrowUp' });
    expect(fromFile3).toHaveFocus();

    fireEvent.keyDown(fromCloud, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'cloud' }), expect.anything());
  });

  it('keeps clicked submenu open after mouse leave and closes on outside click', () => {
    renderWithTheme(<RdsTieredMenu items={sampleItems} />);
    const importBtn = screen.getByRole('menuitem', { name: 'Import' });
    const wrapper = importBtn.parentElement!;

    fireEvent.click(importBtn);
    expect(screen.getByRole('menuitem', { name: 'From file' })).toBeInTheDocument();

    fireEvent.mouseLeave(wrapper);
    expect(screen.getByRole('menuitem', { name: 'From file' })).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menuitem', { name: 'From file' })).not.toBeInTheDocument();
  });

  it('respects disabled prop on popup trigger', () => {
    renderWithTheme(<RdsTieredMenu items={sampleItems} popup triggerLabel="Actions" disabled />);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('has no axe accessibility violations', async () => {
    const { container } = renderWithTheme(<RdsTieredMenu items={sampleItems} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
