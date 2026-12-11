import { createRef, useState } from 'react';
import { act, render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompPickList, { type RdsCompPickListValue } from './rds-comp-pick-list';

interface Item {
  id: string;
  label: string;
}

const make = (...labels: string[]): Item[] => labels.map((label) => ({ id: label.toLowerCase(), label }));

const defaultValue = (): RdsCompPickListValue<Item> => ({
  source: make('Apple', 'Banana', 'Cherry', 'Date'),
  target: make('Elderberry', 'Fig'),
});

const source = () => screen.getByRole('listbox', { name: 'Available' });
const target = () => screen.getByRole('listbox', { name: 'Selected' });
const labels = (listbox: HTMLElement) => within(listbox).queryAllByRole('option').map((o) => o.textContent);
const button = (name: string) => screen.getByRole('button', { name });

describe('RdsCompPickList', () => {
  it.each([
    ['Move up', ['Banana', 'Cherry'], ['Banana', 'Cherry', 'Apple', 'Date']],
    ['Move down', ['Banana', 'Cherry'], ['Apple', 'Date', 'Banana', 'Cherry']],
    ['Move to top', ['Cherry', 'Date'], ['Cherry', 'Date', 'Apple', 'Banana']],
    ['Move to bottom', ['Apple', 'Cherry'], ['Banana', 'Date', 'Apple', 'Cherry']],
    ['Move up', ['Apple', 'Cherry'], ['Apple', 'Cherry', 'Banana', 'Date']],
    ['Move down', ['Banana', 'Date'], ['Apple', 'Cherry', 'Banana', 'Date']],
  ])('"%s" with %j selected moves them as a block', async (action, selected, expected) => {
    const user = userEvent.setup();
    render(<RdsCompPickList defaultValue={defaultValue()} />);
    for (const name of selected) await user.click(within(source()).getByRole('option', { name }));
    await user.click(within(screen.getByRole('group', { name: 'Reorder available items' })).getByRole('button', { name: action }));
    expect(labels(source())).toEqual(expected);
  });

  it('disables reorder buttons that would not change anything', async () => {
    const user = userEvent.setup();
    render(<RdsCompPickList defaultValue={defaultValue()} />);
    const group = within(screen.getByRole('group', { name: 'Reorder available items' }));
    expect(group.getByRole('button', { name: 'Move up' })).toBeDisabled();
    await user.click(within(source()).getByRole('option', { name: 'Apple' }));
    await user.click(within(source()).getByRole('option', { name: 'Banana' }));
    expect(group.getByRole('button', { name: 'Move to top' })).toBeDisabled();
    expect(group.getByRole('button', { name: 'Move down' })).toBeEnabled();
  });

  it('renders both lists with headers and items', () => {
    render(<RdsCompPickList defaultValue={defaultValue()} />);
    expect(labels(source())).toEqual(['Apple', 'Banana', 'Cherry', 'Date']);
    expect(labels(target())).toEqual(['Elderberry', 'Fig']);
    expect(source()).toHaveAttribute('aria-multiselectable', 'true');
  });

  it('uses custom headers', () => {
    render(<RdsCompPickList defaultValue={defaultValue()} sourceHeader="From" targetHeader="To" />);
    expect(screen.getByRole('listbox', { name: 'From' })).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'To' })).toBeInTheDocument();
  });

  it('moves selected items to the target and back, calling onChange with both lists', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<RdsCompPickList defaultValue={defaultValue()} onChange={onChange} />);

    expect(button('Move selected to target')).toBeDisabled();
    await user.click(within(source()).getByRole('option', { name: 'Banana' }));
    await user.click(within(source()).getByRole('option', { name: 'Date' }));
    await user.click(button('Move selected to target'));

    expect(labels(source())).toEqual(['Apple', 'Cherry']);
    expect(labels(target())).toEqual(['Elderberry', 'Fig', 'Banana', 'Date']);
    const [value, details] = onChange.mock.calls[0];
    expect(value.source.map((i: Item) => i.id)).toEqual(['apple', 'cherry']);
    expect(value.target.map((i: Item) => i.id)).toEqual(['elderberry', 'fig', 'banana', 'date']);
    expect(details).toEqual({ action: 'moveToTarget', list: 'source', items: make('Banana', 'Date') });

    await user.click(within(target()).getByRole('option', { name: 'Fig' }));
    await user.click(button('Move selected to source'));
    expect(labels(source())).toEqual(['Apple', 'Cherry', 'Fig']);
    expect(onChange.mock.calls[1][1].action).toBe('moveToSource');
  });

  it('moves all items in either direction', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<RdsCompPickList defaultValue={defaultValue()} onChange={onChange} />);

    await user.click(button('Move all to target'));
    expect(labels(source())).toEqual([]);
    expect(labels(target())).toHaveLength(6);
    expect(onChange.mock.calls[0][1].action).toBe('moveAllToTarget');
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('No items');
    expect(button('Move all to target')).toBeDisabled();

    await user.click(button('Move all to source'));
    expect(labels(target())).toEqual([]);
    expect(onChange.mock.calls[1][1].action).toBe('moveAllToSource');
  });

  it('moves an item on double-click', async () => {
    const user = userEvent.setup();
    render(<RdsCompPickList defaultValue={defaultValue()} />);
    await user.dblClick(within(source()).getByRole('option', { name: 'Cherry' }));
    expect(labels(target())).toEqual(['Elderberry', 'Fig', 'Cherry']);
  });

  it('reorders with the up, down, top and bottom buttons', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<RdsCompPickList defaultValue={defaultValue()} onChange={onChange} />);
    const sourceButtons = within(screen.getByRole('group', { name: 'Reorder available items' }));

    await user.click(within(source()).getByRole('option', { name: 'Cherry' }));
    await user.click(sourceButtons.getByRole('button', { name: 'Move up' }));
    expect(labels(source())).toEqual(['Apple', 'Cherry', 'Banana', 'Date']);
    expect(onChange.mock.calls[0][1]).toEqual({ action: 'reorder', list: 'source', items: make('Cherry') });

    await user.click(sourceButtons.getByRole('button', { name: 'Move to top' }));
    expect(labels(source())).toEqual(['Cherry', 'Apple', 'Banana', 'Date']);
    expect(sourceButtons.getByRole('button', { name: 'Move up' })).toBeDisabled();

    await user.click(sourceButtons.getByRole('button', { name: 'Move down' }));
    expect(labels(source())).toEqual(['Apple', 'Cherry', 'Banana', 'Date']);

    await user.click(sourceButtons.getByRole('button', { name: 'Move to bottom' }));
    expect(labels(source())).toEqual(['Apple', 'Banana', 'Date', 'Cherry']);
    expect(sourceButtons.getByRole('button', { name: 'Move down' })).toBeDisabled();
  });

  it('hides the reorder buttons when showReorderControls is false', () => {
    render(<RdsCompPickList defaultValue={defaultValue()} showReorderControls={false} />);
    expect(screen.queryByRole('button', { name: 'Move up' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Reorder available items' })).not.toBeInTheDocument();
  });

  it('supports single selection', async () => {
    const user = userEvent.setup();
    render(<RdsCompPickList defaultValue={defaultValue()} selectionMode="single" />);
    expect(source()).not.toHaveAttribute('aria-multiselectable');
    expect(within(source()).queryAllByRole('checkbox', { hidden: true })).toHaveLength(0);

    await user.click(within(source()).getByRole('option', { name: 'Apple' }));
    await user.click(within(source()).getByRole('option', { name: 'Banana' }));
    expect(within(source()).getByRole('option', { name: 'Apple' })).toHaveAttribute('aria-selected', 'false');
    expect(within(source()).getByRole('option', { name: 'Banana' })).toHaveAttribute('aria-selected', 'true');
  });

  it('toggles items and selects ranges with Shift+click in multiple mode', async () => {
    const user = userEvent.setup();
    render(<RdsCompPickList defaultValue={defaultValue()} />);
    const option = (name: string) => within(source()).getByRole('option', { name });

    await user.click(option('Apple'));
    await user.click(option('Apple'));
    expect(option('Apple')).toHaveAttribute('aria-selected', 'false');

    await user.click(option('Apple'));
    await user.keyboard('{Shift>}');
    await user.click(option('Cherry'));
    await user.keyboard('{/Shift}');
    expect(['Apple', 'Banana', 'Cherry'].map((n) => option(n).getAttribute('aria-selected'))).toEqual(['true', 'true', 'true']);
    expect(option('Date')).toHaveAttribute('aria-selected', 'false');
  });

  describe('keyboard', () => {
    it('navigates, selects with Space and moves with Enter', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<RdsCompPickList defaultValue={defaultValue()} onChange={onChange} />);

      act(() => source().focus());
      expect(source()).toHaveAttribute('aria-activedescendant', within(source()).getAllByRole('option')[0].id);
      await user.keyboard('{ArrowDown}');
      const banana = within(source()).getByRole('option', { name: 'Banana' });
      expect(source()).toHaveAttribute('aria-activedescendant', banana.id);
      await user.keyboard(' ');
      expect(banana).toHaveAttribute('aria-selected', 'true');
      await user.keyboard('{End}');
      await user.keyboard(' ');
      await user.keyboard('{Enter}');
      expect(labels(target())).toEqual(['Elderberry', 'Fig', 'Banana', 'Date']);
      expect(onChange.mock.calls[0][1].action).toBe('moveToTarget');
    });

    it('moves the focused item with Enter when nothing is selected', async () => {
      const user = userEvent.setup();
      render(<RdsCompPickList defaultValue={defaultValue()} />);
      act(() => target().focus());
      await user.keyboard('{Enter}');
      expect(labels(source())).toEqual(['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry']);
    });

    it('extends the selection with Shift+Arrow and selects all with Ctrl+A', async () => {
      const user = userEvent.setup();
      render(<RdsCompPickList defaultValue={defaultValue()} />);
      act(() => source().focus());
      await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
      const selected = () => within(source()).getAllByRole('option').filter((o) => o.getAttribute('aria-selected') === 'true');
      expect(selected().map((o) => o.textContent)).toEqual(['Apple', 'Banana', 'Cherry']);
      await user.keyboard('{Control>}a{/Control}');
      expect(selected()).toHaveLength(4);
    });

    it('selection follows focus in single mode and Home/End jump', async () => {
      const user = userEvent.setup();
      render(<RdsCompPickList defaultValue={defaultValue()} selectionMode="single" />);
      act(() => source().focus());
      await user.keyboard('{End}');
      expect(within(source()).getByRole('option', { name: 'Date' })).toHaveAttribute('aria-selected', 'true');
      await user.keyboard('{Home}');
      expect(within(source()).getByRole('option', { name: 'Apple' })).toHaveAttribute('aria-selected', 'true');
      expect(within(source()).getByRole('option', { name: 'Date' })).toHaveAttribute('aria-selected', 'false');
    });

    it('reorders with Alt+Arrow keys', async () => {
      const user = userEvent.setup();
      render(<RdsCompPickList defaultValue={defaultValue()} />);
      await user.click(within(source()).getByRole('option', { name: 'Apple' }));
      act(() => source().focus());
      await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      expect(labels(source())).toEqual(['Banana', 'Apple', 'Cherry', 'Date']);
    });
  });

  describe('drag and drop', () => {
    const dataTransfer = () => ({ setData: jest.fn(), getData: jest.fn(), effectAllowed: '', dropEffect: '' });
    const option = (listbox: HTMLElement, name: string) => within(listbox).getByRole('option', { name });

    // jsdom boxes have no size, so hovering an item always means "drop before it".
    const dragTo = (item: HTMLElement, over: HTMLElement, list: HTMLElement) => {
      const dt = dataTransfer();
      fireEvent.dragStart(item, { dataTransfer: dt });
      fireEvent.dragOver(over, { dataTransfer: dt, clientY: 0 });
      fireEvent.drop(list, { dataTransfer: dt });
      fireEvent.dragEnd(item, { dataTransfer: dt });
    };

    it('is off by default: items are not draggable and a drag does nothing', () => {
      const onChange = jest.fn();
      render(<RdsCompPickList defaultValue={defaultValue()} onChange={onChange} />);
      expect(option(source(), 'Apple')).toHaveAttribute('draggable', 'false');
      dragTo(option(source(), 'Apple'), option(target(), 'Fig'), target());
      expect(onChange).not.toHaveBeenCalled();
      expect(labels(target())).toEqual(['Elderberry', 'Fig']);
    });

    it('moves an item to the other list at the drop position', () => {
      const onChange = jest.fn();
      render(<RdsCompPickList dragDrop defaultValue={defaultValue()} onChange={onChange} />);
      dragTo(option(source(), 'Banana'), option(target(), 'Fig'), target());
      expect(labels(source())).toEqual(['Apple', 'Cherry', 'Date']);
      expect(labels(target())).toEqual(['Elderberry', 'Banana', 'Fig']);
      expect(onChange.mock.calls[0][1]).toEqual({ action: 'moveToTarget', list: 'source', items: make('Banana') });
    });

    it('drops at the end when released over the empty part of the list', () => {
      render(<RdsCompPickList dragDrop defaultValue={defaultValue()} />);
      const dt = dataTransfer();
      fireEvent.dragStart(option(target(), 'Elderberry'), { dataTransfer: dt });
      fireEvent.dragOver(source(), { dataTransfer: dt });
      fireEvent.drop(source(), { dataTransfer: dt });
      expect(labels(source())).toEqual(['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry']);
    });

    it('drags all selected items together', async () => {
      const user = userEvent.setup();
      render(<RdsCompPickList dragDrop defaultValue={defaultValue()} />);
      await user.click(option(source(), 'Apple'));
      await user.click(option(source(), 'Cherry'));
      dragTo(option(source(), 'Cherry'), option(target(), 'Elderberry'), target());
      expect(labels(target())).toEqual(['Apple', 'Cherry', 'Elderberry', 'Fig']);
      expect(labels(source())).toEqual(['Banana', 'Date']);
    });

    it('reorders within a list', () => {
      const onChange = jest.fn();
      render(<RdsCompPickList dragDrop defaultValue={defaultValue()} onChange={onChange} />);
      dragTo(option(source(), 'Date'), option(source(), 'Apple'), source());
      expect(labels(source())).toEqual(['Date', 'Apple', 'Banana', 'Cherry']);
      expect(onChange.mock.calls[0][1].action).toBe('reorder');
    });

    it('does not reorder by drag when showReorderControls is false, but still moves between lists', () => {
      const onChange = jest.fn();
      render(<RdsCompPickList dragDrop defaultValue={defaultValue()} onChange={onChange} showReorderControls={false} />);
      dragTo(option(source(), 'Date'), option(source(), 'Apple'), source());
      expect(labels(source())).toEqual(['Apple', 'Banana', 'Cherry', 'Date']);
      expect(onChange).not.toHaveBeenCalled();
      dragTo(option(source(), 'Date'), option(target(), 'Fig'), target());
      expect(labels(target())).toEqual(['Elderberry', 'Date', 'Fig']);
    });

    it('shows a drop indicator while dragging over a list', () => {
      render(<RdsCompPickList dragDrop defaultValue={defaultValue()} />);
      const dt = dataTransfer();
      fireEvent.dragStart(option(source(), 'Apple'), { dataTransfer: dt });
      expect(option(source(), 'Apple')).toHaveClass('rds-comp-pick-list__item--dragging');
      fireEvent.dragOver(option(target(), 'Fig'), { dataTransfer: dt, clientY: 0 });
      expect(target()).toHaveClass('rds-comp-pick-list__list--drop-target');
      expect(option(target(), 'Fig')).toHaveClass('rds-comp-pick-list__item--drop-before');
      fireEvent.dragEnd(option(source(), 'Apple'), { dataTransfer: dt });
      expect(target()).not.toHaveClass('rds-comp-pick-list__list--drop-target');
    });

    it('cannot drag when disabled', () => {
      const onChange = jest.fn();
      render(<RdsCompPickList dragDrop defaultValue={defaultValue()} onChange={onChange} disabled />);
      expect(option(source(), 'Apple')).toHaveAttribute('draggable', 'false');
      dragTo(option(source(), 'Apple'), option(target(), 'Fig'), target());
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  it('has no tooltips on the move buttons', async () => {
    const user = userEvent.setup();
    render(<RdsCompPickList defaultValue={defaultValue()} />);
    await user.hover(button('Move all to target'));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(button('Move all to target')).not.toHaveAttribute('title');
  });

  describe('filter', () => {
    it('filters each list and moves only the matching items with "move all"', async () => {
      const user = userEvent.setup();
      render(<RdsCompPickList defaultValue={defaultValue()} filter />);
      await user.type(screen.getByRole('textbox', { name: 'Filter available items' }), 'an');
      expect(labels(source())).toEqual(['Banana']);

      await user.click(button('Move all to target'));
      expect(labels(target())).toEqual(['Elderberry', 'Fig', 'Banana']);

      expect(screen.getAllByRole('status')[0]).toHaveTextContent('No matching items');
      await user.clear(screen.getByRole('textbox', { name: 'Filter available items' }));
      expect(labels(source())).toEqual(['Apple', 'Cherry', 'Date']);
    });

    it('does not move selected items hidden by the filter', async () => {
      const user = userEvent.setup();
      render(<RdsCompPickList defaultValue={defaultValue()} filter />);
      await user.click(within(source()).getByRole('option', { name: 'Apple' }));
      await user.click(within(source()).getByRole('option', { name: 'Banana' }));
      await user.type(screen.getByRole('textbox', { name: 'Filter available items' }), 'ban');
      await user.click(button('Move selected to target'));
      expect(labels(target())).toEqual(['Elderberry', 'Fig', 'Banana']);
    });

    it('uses `name` as the label for display and filtering', async () => {
      const user = userEvent.setup();
      const people = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ben' }];
      render(<RdsCompPickList defaultValue={{ source: people, target: [] }} filter />);
      expect(labels(source())).toEqual(['Asha', 'Ben']);
      await user.type(screen.getByRole('textbox', { name: 'Filter available items' }), 'be');
      expect(labels(source())).toEqual(['Ben']);
    });
  });

  it('renders a custom item template with its state', async () => {
    const user = userEvent.setup();
    render(
      <RdsCompPickList
        defaultValue={defaultValue()}
        itemTemplate={(item, state) => (
          <span data-testid={`tpl-${item.id}`}>
            {item.label} ({state.list}{state.selected ? ', selected' : ''})
          </span>
        )}
      />,
    );
    expect(screen.getByTestId('tpl-apple')).toHaveTextContent('Apple (source)');
    await user.click(within(source()).getByRole('option', { name: /Apple/ }));
    expect(screen.getByTestId('tpl-apple')).toHaveTextContent('Apple (source, selected)');
  });

  it('disables every interaction when disabled', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<RdsCompPickList defaultValue={defaultValue()} onChange={onChange} filter disabled />);
    for (const b of screen.getAllByRole('button')) expect(b).toBeDisabled();
    expect(source()).toHaveAttribute('aria-disabled', 'true');
    expect(source()).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('textbox', { name: 'Filter available items' })).toBeDisabled();

    await user.click(within(source()).getByRole('option', { name: 'Apple' }));
    await user.dblClick(within(source()).getByRole('option', { name: 'Apple' }));
    fireEvent.keyDown(source(), { key: 'Enter' });
    expect(within(source()).getByRole('option', { name: 'Apple' })).toHaveAttribute('aria-selected', 'false');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('works as a controlled component', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState(defaultValue());
      return (
        <>
          <RdsCompPickList value={value} onChange={(next) => setValue(next)} />
          <span data-testid="count">{value.target.length}</span>
        </>
      );
    }
    render(<Controlled />);
    await user.click(button('Move all to target'));
    expect(screen.getByTestId('count')).toHaveTextContent('6');
  });

  it('does not change a controlled value without the parent updating it', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<RdsCompPickList value={defaultValue()} onChange={onChange} />);
    await user.click(button('Move all to target'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(labels(source())).toEqual(['Apple', 'Banana', 'Cherry', 'Date']);
  });

  it('works with primitive items', async () => {
    const user = userEvent.setup();
    render(<RdsCompPickList defaultValue={{ source: ['One', 'Two'], target: [] }} />);
    await user.dblClick(within(source()).getByRole('option', { name: 'Two' }));
    expect(labels(target())).toEqual(['Two']);
  });

  it('forwards ref, className, sx, size and DOM props to the root', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <RdsCompPickList
        ref={ref}
        defaultValue={defaultValue()}
        className="custom"
        size="small"
        data-testid="pick"
        sx={{ marginTop: '3px' }}
      />,
    );
    const root = screen.getByTestId('pick');
    expect(ref.current).toBe(root);
    expect(root).toHaveClass('rds-comp-pick-list', 'rds-comp-pick-list--small', 'custom');
    expect(root).toHaveStyle({ marginTop: '3px' });
  });

  it('does not import MUI or icon libraries directly', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const source = require('fs').readFileSync(require('path').join(__dirname, 'rds-comp-pick-list.tsx'), 'utf8');
    expect(source).not.toMatch(/from ['"]@mui\//);
  });

  it.each([
    ['multiple', {}],
    ['single', { selectionMode: 'single' as const }],
    ['filter', { filter: true }],
    ['disabled', { disabled: true }],
  ])('has no axe violations (%s)', async (_name, props) => {
    const { container } = render(<RdsCompPickList defaultValue={defaultValue()} {...props} />);
    await userEvent.click(within(source()).getByRole('option', { name: 'Apple' }));
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations with empty lists', async () => {
    const { container } = render(<RdsCompPickList />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
