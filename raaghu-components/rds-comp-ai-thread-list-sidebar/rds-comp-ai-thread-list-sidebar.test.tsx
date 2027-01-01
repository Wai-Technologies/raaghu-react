import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiThreadListSidebar from './rds-comp-ai-thread-list-sidebar';

const threadList = { threads: [{ id: '1', title: 'First chat' }], onSelect: () => {}, onCreate: () => {} };
const button = (name: string) => screen.getByRole('button', { name });
const matchMedia = window.matchMedia;
const smallScreen = () => {
  window.matchMedia = (query: string) => ({ ...matchMedia(query), matches: true });
};

describe('RdsCompAiThreadListSidebar', () => {
  afterEach(() => {
    window.matchMedia = matchMedia;
  });

  it('is a named navigation region with header, chats and footer', () => {
    render(<RdsCompAiThreadListSidebar threadList={threadList} header="Brand" footer="Account" />);
    const nav = screen.getByRole('navigation', { name: 'Chat history' });
    expect(nav).toHaveTextContent('Brand');
    expect(nav).toHaveTextContent('First chat');
    expect(nav).toHaveTextContent('Account');
    expect(button('Close sidebar')).toHaveAttribute('aria-expanded', 'true');
  });

  it('shrinks to icons and opens again', () => {
    const onOpenChange = jest.fn();
    render(
      <RdsCompAiThreadListSidebar
        threadList={threadList}
        footer={(compact) => (compact ? 'F' : 'Account')}
        onOpenChange={onOpenChange}
      />,
    );
    button('Close sidebar').focus();
    fireEvent.click(button('Close sidebar'));
    expect(button('Open sidebar')).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByText('First chat')).not.toBeInTheDocument();
    expect(button('New chat')).toBeInTheDocument();
    expect(screen.getByRole('navigation')).toHaveTextContent('F');
    fireEvent.click(button('Open sidebar'));
    expect(screen.getByText('First chat')).toBeInTheDocument();
  });

  it('keeps only the button when hidden', () => {
    render(<RdsCompAiThreadListSidebar threadList={threadList} header="Brand" collapsible="hidden" defaultOpen={false} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(button('Open sidebar')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Brand')).not.toBeInTheDocument();
  });

  it('follows a controlled open value', () => {
    const onOpenChange = jest.fn();
    render(<RdsCompAiThreadListSidebar threadList={threadList} open onOpenChange={onOpenChange} />);
    fireEvent.click(button('Close sidebar'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByText('First chat')).toBeInTheDocument();
  });

  it('opens as a drawer on small screens and closes after a choice', async () => {
    smallScreen();
    const onSelect = jest.fn();
    render(<RdsCompAiThreadListSidebar threadList={{ ...threadList, onSelect }} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(button('Open sidebar')).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(button('Open sidebar'));
    expect(screen.getByRole('dialog', { name: 'Chat history' })).toBeInTheDocument();
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
    fireEvent.click(screen.getByText('First chat'));
    expect(onSelect).toHaveBeenCalledWith('1');
    expect(screen.getByRole('button', { name: 'Open sidebar', hidden: true })).toHaveAttribute('aria-expanded', 'false');
  });

  it('forwards root props', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<RdsCompAiThreadListSidebar threadList={threadList} ref={ref} className="extra" id="root" />);
    expect(ref.current).toBe(container.firstChild);
    expect(container.firstChild).toHaveClass('rds-comp-ai-thread-list-sidebar', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiThreadListSidebar threadList={threadList} variant="floating" placement="right" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
