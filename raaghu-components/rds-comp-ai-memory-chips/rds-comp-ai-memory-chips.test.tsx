import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiMemoryChips, { type RdsAiMemoryFact } from './rds-comp-ai-memory-chips';

const FACTS: RdsAiMemoryFact[] = [
  { id: 'a', text: 'Prefers short answers', status: 'new' },
  { id: 'b', text: 'Lives in Pune', status: 'updated' },
  { id: 'c', text: 'Uses React' },
];

const LONG = 'Prefers answers with a short summary first and then the details as a numbered list';

const Removable = ({ facts = FACTS, emptyText }: { facts?: RdsAiMemoryFact[]; emptyText?: string }) => {
  const [items, setItems] = useState(facts);
  return (
    <RdsCompAiMemoryChips
      facts={items}
      emptyText={emptyText}
      onForget={(fact) => setItems((current) => current.filter((item) => item.id !== fact.id))}
    />
  );
};

describe('RdsCompAiMemoryChips', () => {
  it('shows one chip per fact in a named list', () => {
    render(<RdsCompAiMemoryChips facts={FACTS} />);
    expect(screen.getByRole('list', { name: 'Saved memories' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Uses React')).toBeInTheDocument();
  });

  it('marks new and updated facts with text', () => {
    render(<RdsCompAiMemoryChips facts={FACTS} />);
    expect(screen.getByText('New')).toBeInTheDocument();
    expect(screen.getByText('Updated')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')[2]).not.toHaveTextContent(/New|Updated/);
  });

  it('names each Forget button with its fact and calls onForget', () => {
    const onForget = jest.fn();
    render(<RdsCompAiMemoryChips facts={FACTS} onForget={onForget} />);
    fireEvent.click(screen.getByRole('button', { name: 'Forget: Lives in Pune' }));
    expect(onForget).toHaveBeenCalledWith(FACTS[1]);
  });

  it('has no Forget buttons when read-only', () => {
    render(<RdsCompAiMemoryChips facts={FACTS} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('moves focus to the next chip after one is removed', () => {
    render(<Removable />);
    fireEvent.click(screen.getByRole('button', { name: 'Forget: Prefers short answers' }));
    expect(screen.getByRole('button', { name: 'Forget: Lives in Pune' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Forget: Uses React' }));
    expect(screen.getByRole('button', { name: 'Forget: Lives in Pune' })).toHaveFocus();
  });

  it('moves focus to the empty message after the last chip is removed', () => {
    render(<Removable facts={[FACTS[2]]} emptyText="Nothing saved yet" />);
    fireEvent.click(screen.getByRole('button', { name: 'Forget: Uses React' }));
    expect(screen.getByText('Nothing saved yet')).toHaveFocus();
  });

  it('shortens long facts and keeps the full text available', () => {
    render(<RdsCompAiMemoryChips facts={[{ id: 'l', text: LONG }]} maxLength={20} onForget={() => {}} />);
    expect(screen.getByText('Prefers answers with…')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText(LONG)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Forget: ${LONG}` })).toBeInTheDocument();
  });

  it('shows nothing, or the empty message, without facts', () => {
    const { container, rerender } = render(<RdsCompAiMemoryChips facts={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<RdsCompAiMemoryChips facts={[]} emptyText="Nothing saved yet" />);
    expect(screen.getByText('Nothing saved yet')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('uses custom labels and forwards root props', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <RdsCompAiMemoryChips
        facts={FACTS}
        onForget={() => {}}
        labels={{ forget: 'Vergessen', new: 'Neu' }}
        className="extra"
        data-testid="root"
        ref={ref}
      />,
    );
    expect(screen.getByText('Neu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vergessen: Uses React' })).toBeInTheDocument();
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-memory-chips', 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it.each([
    ['editable', { facts: [...FACTS, { id: 'l', text: LONG }], onForget: () => {} }],
    ['read-only', { facts: FACTS }],
    ['empty', { facts: [], emptyText: 'Nothing saved yet' }],
  ])('has no accessibility violations: %s', async (_, props) => {
    const { container } = render(<RdsCompAiMemoryChips {...props} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
