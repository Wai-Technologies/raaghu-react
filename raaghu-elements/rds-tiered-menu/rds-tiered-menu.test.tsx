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

  it('opens nested submenu on hover and invokes command on leaf click', () => {
    const command = jest.fn();
    const items: RdsTieredMenuItem[] = [
      {
        id: 'import',
        label: 'Import',
        items: [{ id: 'file', label: 'From file', command }],
      },
    ];

    renderWithTheme(<RdsTieredMenu items={items} />);
    fireEvent.mouseEnter(screen.getByRole('menuitem', { name: 'Import' }).parentElement!);
    const leaf = screen.getByRole('menuitem', { name: 'From file' });
    expect(leaf).toBeInTheDocument();

    fireEvent.click(leaf);
    expect(command).toHaveBeenCalledTimes(1);
  });

  it('supports popup mode: opens from trigger and closes on Escape and outside click', () => {
    renderWithTheme(<RdsTieredMenu items={sampleItems} popup triggerLabel="Actions" />);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('supports keyboard navigation across items and submenus', () => {
    const onSelect = jest.fn();
    renderWithTheme(<RdsTieredMenu items={sampleItems} onSelect={onSelect} />);

    const newFile = screen.getByRole('menuitem', { name: 'New file' });
    const importItem = screen.getByRole('menuitem', { name: 'Import' });

    newFile.focus();
    fireEvent.keyDown(newFile, { key: 'ArrowDown' });
    expect(importItem).toHaveFocus();

    fireEvent.keyDown(importItem, { key: 'ArrowRight' });
    const fromFile = screen.getByRole('menuitem', { name: 'From file' });
    expect(fromFile).toHaveFocus();

    fireEvent.keyDown(fromFile, { key: 'ArrowDown' });
    const fromCloud = screen.getByRole('menuitem', { name: 'From cloud' });
    expect(fromCloud).toHaveFocus();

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

  it('has no axe accessibility violations', async () => {
    const { container } = renderWithTheme(<RdsTieredMenu items={sampleItems} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
