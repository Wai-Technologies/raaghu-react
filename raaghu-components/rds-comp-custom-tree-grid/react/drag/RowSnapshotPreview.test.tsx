/** Row drag preview `preview: 'row'`: a snapshot of the dragged row. */
import { render } from '@testing-library/react';
import { RowSnapshotPreview } from './RowSnapshotPreview';

function gridWithRow(): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = `
    <div role="row" data-rtg-row="kpi-1" data-row-id="kpi-1" class="rtg__row" style="position:absolute;top:120px;transform:translateY(40px)">
      <div role="gridcell" data-field="__rtgDrag" class="rtg__cell" style="position:sticky;left:0px"><button data-rtg-drag-handle="">⋮⋮</button></div>
      <div role="gridcell" data-field="kpi" class="rtg__cell" id="cell-kpi"><span>Revenue</span></div>
      <div role="gridcell" data-field="jan" class="rtg__cell"><input value="5" /></div>
    </div>`;
  document.body.appendChild(root);
  return root;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('RowSnapshotPreview', () => {
  it('snapshots every cell of the dragged row, unpositioned, with the default look', () => {
    const root = gridWithRow();
    const { container } = render(<RowSnapshotPreview rowKey="kpi-1" getGridElement={() => root} />);
    const host = container.querySelector<HTMLElement>('.rtg__drag-row-snapshot')!;
    expect(host.style.opacity).toBe('0.92');
    expect(host.style.boxShadow).toContain('rgba(0, 0, 0, 0.18)');
    const snapshot = host.firstElementChild as HTMLElement;
    expect(snapshot.querySelectorAll('[role="gridcell"]')).toHaveLength(3);
    expect(snapshot.textContent).toContain('Revenue');
    expect(snapshot.style.position).toBe('relative');
    expect(snapshot.style.transform).toBe('none');
    const dragCell = snapshot.querySelector<HTMLElement>('[data-field="__rtgDrag"]')!;
    expect(dragCell.style.position).toBe('relative');
    const leftAfterAuto = document.createElement('div').style;
    leftAfterAuto.left = '0px';
    leftAfterAuto.left = 'auto';
    expect(dragCell.style.left).toBe(leftAfterAuto.left);
  });

  it('takes its look from the grid CSS variables', () => {
    const root = gridWithRow();
    root.style.setProperty('--rtg-drag-row-opacity', '0.5');
    root.style.setProperty('--rtg-drag-row-shadow', '0 1px 2px red');
    const { container } = render(<RowSnapshotPreview rowKey="kpi-1" getGridElement={() => root} />);
    const host = container.querySelector<HTMLElement>('.rtg__drag-row-snapshot')!;
    expect(host.style.opacity).toBe('0.5');
    expect(host.style.boxShadow).toContain('red');
  });

  it('is never matched as a real row / cell by DOM lookups', () => {
    const root = gridWithRow();
    const { container } = render(<RowSnapshotPreview rowKey="kpi-1" getGridElement={() => root} />);
    const host = container.querySelector<HTMLElement>('.rtg__drag-row-snapshot')!;
    expect(host.querySelector('[data-rtg-row], [data-row-id], [id]')).toBeNull();
    expect(document.querySelectorAll('[data-rtg-row="kpi-1"]')).toHaveLength(1);
    expect(host.querySelector('input')!.tabIndex).toBe(-1);
  });

  it('renders empty when the row is not in the grid', () => {
    const root = gridWithRow();
    const { container } = render(
      <RowSnapshotPreview rowKey="missing" getGridElement={() => root} />
    );
    expect(container.querySelector('.rtg__drag-row-snapshot')!.childElementCount).toBe(0);
  });
});
