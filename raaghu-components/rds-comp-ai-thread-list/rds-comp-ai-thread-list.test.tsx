import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiThreadList from './rds-comp-ai-thread-list';

const threads = [
  { id: '1', title: 'Older', updatedAt: new Date('2026-01-01') },
  { id: '2', title: 'Newer', updatedAt: new Date('2026-02-01') },
  { id: '3', title: 'Kept', updatedAt: new Date('2025-01-01'), pinned: true },
];

const titles = () => screen.getAllByRole('listitem').map((item) => item.textContent);

const openAction = (title: string, action: string) => {
  fireEvent.click(screen.getByRole('button', { name: `Actions for ${title}` }));
  fireEvent.click(screen.getByRole('menuitem', { name: action }));
};

describe('RdsCompAiThreadList', () => {
  it('lists pinned chats first, then the newest', () => {
    render(<RdsCompAiThreadList threads={threads} onSelect={jest.fn()} />);
    expect(titles()).toEqual(['Kept', 'Newer', 'Older']);
  });

  it('groups chats by date', () => {
    const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);
    render(
      <RdsCompAiThreadList
        threads={[
          { id: 'a', title: 'Now', updatedAt: daysAgo(0) },
          { id: 'b', title: 'Before', updatedAt: daysAgo(1) },
          { id: 'c', title: 'Long ago', updatedAt: daysAgo(30) },
        ]}
        onSelect={jest.fn()}
      />,
    );
    for (const name of ['Today', 'Yesterday', 'Earlier']) {
      expect(screen.getByRole('list', { name })).toBeInTheDocument();
    }
  });

  it('shows placeholders while loading', () => {
    render(<RdsCompAiThreadList threads={threads} onSelect={jest.fn()} searchable loading />);
    expect(screen.getByRole('status', { name: 'Loading chats' })).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('names untitled chats', () => {
    render(<RdsCompAiThreadList threads={[{ id: 'u' }, { id: 'e', title: '  ' }]} onSelect={jest.fn()} />);
    expect(screen.getAllByRole('button', { name: 'New chat' })).toHaveLength(2);
  });

  it('selects a chat and marks the active one', () => {
    const onSelect = jest.fn();
    render(<RdsCompAiThreadList threads={threads} activeId="2" onSelect={onSelect} />);
    expect(screen.getByRole('button', { name: 'Newer' })).toHaveAttribute('aria-current', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Older' }));
    expect(onSelect).toHaveBeenCalledWith('1');
  });

  it('filters by title and reports no matches', () => {
    render(<RdsCompAiThreadList threads={threads} onSelect={jest.fn()} searchable />);
    const field = screen.getByRole('textbox', { name: 'Search chats' });
    fireEvent.change(field, { target: { value: 'new' } });
    expect(titles()).toEqual(['Newer']);
    fireEvent.change(field, { target: { value: 'zzz' } });
    expect(screen.getByRole('status')).toHaveTextContent('No matching chats');
  });

  it('shows the empty message and creates a chat', () => {
    const onCreate = jest.fn();
    render(<RdsCompAiThreadList threads={[]} onSelect={jest.fn()} onCreate={onCreate} />);
    expect(screen.getByRole('status')).toHaveTextContent('No chats yet');
    fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
    expect(onCreate).toHaveBeenCalled();
  });

  it('renames with Enter and cancels with Escape', async () => {
    const onRename = jest.fn();
    render(<RdsCompAiThreadList threads={threads} onSelect={jest.fn()} onRename={onRename} />);

    openAction('Older', 'Rename');
    const field = await screen.findByRole('textbox', { name: 'Chat name' });
    fireEvent.change(field, { target: { value: '  Renamed  ' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onRename).toHaveBeenCalledWith('1', 'Renamed');

    openAction('Newer', 'Rename');
    const next = await screen.findByRole('textbox', { name: 'Chat name' });
    fireEvent.change(next, { target: { value: 'Ignored' } });
    fireEvent.keyDown(next, { key: 'Escape' });
    expect(onRename).toHaveBeenCalledTimes(1);
  });

  it('deletes a chat', () => {
    const onDelete = jest.fn();
    render(<RdsCompAiThreadList threads={threads} onSelect={jest.fn()} onDelete={onDelete} />);
    openAction('Newer', 'Delete');
    expect(onDelete).toHaveBeenCalledWith('2');
  });

  it('hides chat actions without rename or delete', () => {
    render(<RdsCompAiThreadList threads={threads} onSelect={jest.fn()} />);
    expect(screen.queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiThreadList threads={threads} onSelect={jest.fn()} onCreate={jest.fn()} onDelete={jest.fn()} searchable />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('RdsCompAiThreadList archive, status and focus', () => {
  const list = [
    { id: '1', title: 'First', updatedAt: new Date('2026-03-03') },
    { id: '2', title: 'Second', updatedAt: new Date('2026-02-02'), unread: true, running: true },
    { id: '3', title: 'Stored', updatedAt: new Date('2026-01-01'), archived: true },
  ];

  it('keeps archived chats in a section that opens and closes', async () => {
    render(<RdsCompAiThreadList threads={list} onSelect={jest.fn()} />);
    const toggle = screen.getByRole('button', { name: 'Archived (1)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Stored')).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list', { name: 'Archived' })).toHaveTextContent('Stored');
    fireEvent.click(toggle);
    await waitFor(() => expect(screen.queryByText('Stored')).not.toBeInTheDocument());
  });

  it('opens the archived section for a matching search', () => {
    render(<RdsCompAiThreadList threads={list} onSelect={jest.fn()} searchable />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Search chats' }), { target: { value: 'stor' } });
    expect(screen.getByRole('list', { name: 'Archived' })).toHaveTextContent('Stored');
  });

  it('archives and unarchives', () => {
    const onArchive = jest.fn();
    const onUnarchive = jest.fn();
    render(<RdsCompAiThreadList threads={list} onSelect={jest.fn()} onArchive={onArchive} onUnarchive={onUnarchive} />);
    openAction('First', 'Archive');
    expect(onArchive).toHaveBeenCalledWith('1');
    fireEvent.click(screen.getByRole('button', { name: 'Archived (1)', hidden: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Stored', hidden: true }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Unarchive' }));
    expect(onUnarchive).toHaveBeenCalledWith('3');
  });

  it('announces unread and running chats', () => {
    render(<RdsCompAiThreadList threads={list} onSelect={jest.fn()} />);
    const row = screen.getByRole('button', { name: /^Second/ });
    expect(row).toHaveAccessibleName(/Running/);
    expect(row).toHaveAccessibleName(/Unread/);
  });

  it('moves focus to the renamed chat', async () => {
    render(<RdsCompAiThreadList threads={list} onSelect={jest.fn()} onRename={jest.fn()} />);
    openAction('First', 'Rename');
    fireEvent.keyDown(await screen.findByRole('textbox', { name: 'Chat name' }), { key: 'Escape' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'First', hidden: true })).toHaveFocus());
  });

  it('moves focus to the next chat after delete', async () => {
    render(<RdsCompAiThreadList threads={list} onSelect={jest.fn()} onDelete={jest.fn()} />);
    openAction('First', 'Delete');
    await waitFor(() => expect(screen.getByRole('button', { name: /^Second/, hidden: true })).toHaveFocus());
  });

  it('has no accessibility violations with marks and the archive open', async () => {
    const { container } = render(<RdsCompAiThreadList threads={list} onSelect={jest.fn()} onArchive={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Archived (1)' }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
