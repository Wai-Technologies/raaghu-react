import { fireEvent, render, screen } from '@testing-library/react';
import { RdsTreeGrid } from './RdsTreeGrid';
import { commandColumn } from './columns';
import type { GridColumn } from '../core/types';
import { columnMenuFeature, editingFeature } from '../features';

interface Row {
  id: string;
  kpi: string;
}

const data: Row[] = [{ id: 'a', kpi: 'Revenue' }];
const columns: GridColumn<Row>[] = [{ field: 'kpi', headerText: 'KPI', width: 200 }];
const baseProps = { data, columns, rowKey: 'id' as const, height: 300 };

describe('toolbarVariant', () => {
  it('shows the name next to the icon by default', () => {
    render(<RdsTreeGrid<Row> {...baseProps} toolbar={['expandAll']} />);
    expect(screen.getByRole('button', { name: 'Expand all' })).toHaveTextContent('Expand all');
  });

  it('shows only the icon in icon mode, with the name as accessible name and tooltip', async () => {
    render(<RdsTreeGrid<Row> {...baseProps} toolbar={['expandAll']} toolbarVariant="icon" />);
    const button = screen.getByRole('button', { name: 'Expand all' });
    expect(button).toHaveTextContent('');
    fireEvent.mouseOver(button);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Expand all');
  });

  it('keeps disabled icon buttons named', () => {
    render(<RdsTreeGrid<Row> {...baseProps} toolbar={['update', 'cancel']} toolbarVariant="icon" />);
    expect(screen.getByRole('button', { name: 'Update' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});

describe('icon button tooltips', () => {
  it('names the row command buttons with a tooltip instead of a native title', async () => {
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        columns={[...columns, commandColumn<Row>({ buttons: ['edit', 'delete'] })]}
        features={[editingFeature({ mode: 'row', allowDeleting: true })]}
      />
    );
    const edit = screen.getByRole('button', { name: 'Edit' });
    expect(edit).not.toHaveAttribute('title');
    fireEvent.mouseOver(edit);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Edit');
  });

  it('shows the column menu name on hover', async () => {
    render(<RdsTreeGrid<Row> {...baseProps} features={[columnMenuFeature()]} />);
    const menu = document.querySelector<HTMLElement>('.rtg__header-menu')!;
    expect(menu).toHaveAttribute('aria-label', 'KPI column menu');
    fireEvent.mouseOver(menu);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('KPI column menu');
  });
});
