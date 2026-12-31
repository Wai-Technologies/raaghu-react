import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiMessageQueue, { type RdsCompAiMessageQueueProps } from './rds-comp-ai-message-queue';

const QUEUE = [
  { id: 'a', text: 'First' },
  { id: 'b', text: 'Second' },
  { id: 'c', text: 'Third' },
];

const setup = (props: Partial<RdsCompAiMessageQueueProps> = {}) =>
  render(<RdsCompAiMessageQueue queue={QUEUE} onRemove={jest.fn()} {...props} />);

const Controlled = ({ initial = QUEUE }) => {
  const [queue, setQueue] = useState(initial);
  const without = (id: string) => queue.filter((item) => item.id !== id);
  return (
    <RdsCompAiMessageQueue
      queue={queue}
      onRemove={(message) => setQueue(without(message.id))}
      onSendNext={(message) => setQueue([message, ...without(message.id)])}
    />
  );
};

const remove = (text: string) => screen.getByRole('button', { name: `Remove queued message: ${text}` });

describe('RdsCompAiMessageQueue', () => {
  it('shows the running message, positions and count', () => {
    setup({ running: { id: 'r', text: 'Working on it' } });
    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(screen.getByText('Working on it')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['1First', '2Second', '3Third']);
    expect(screen.getByRole('status')).toHaveTextContent('3 queued');
  });

  it('hides the waiting part when the queue is empty', () => {
    setup({ queue: [] });
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('0 queued');
  });

  it('calls back with the removed message', () => {
    const onRemove = jest.fn();
    setup({ onRemove });
    fireEvent.click(remove('Second'));
    expect(onRemove).toHaveBeenCalledWith(QUEUE[1]);
  });

  it('moves focus to the next item, then the previous one, then the count', () => {
    render(<Controlled />);
    fireEvent.click(remove('Second'));
    expect(remove('Third')).toHaveFocus();
    fireEvent.click(remove('Third'));
    expect(remove('First')).toHaveFocus();
    fireEvent.click(remove('First'));
    expect(screen.getByRole('status')).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('0 queued');
  });

  it('offers "Send next" only for messages behind the first, and only with a callback', () => {
    const { unmount } = setup();
    expect(screen.queryByRole('button', { name: /Send next/ })).not.toBeInTheDocument();
    unmount();
    render(<Controlled />);
    expect(screen.queryByRole('button', { name: 'Send next: First' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Send next: Third' }));
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Third');
    expect(remove('Third')).toHaveFocus();
  });

  it('forwards root props', () => {
    const { container } = setup({ className: 'extra', id: 'root' });
    expect(container.firstChild).toHaveClass('rds-comp-ai-message-queue', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = setup({ running: { id: 'r', text: 'Working on it' }, onSendNext: jest.fn() });
    expect(await axe(container)).toHaveNoViolations();
  });
});
