import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiWebPreview from './rds-comp-ai-web-preview';

const frame = <iframe title="Pricing page" srcDoc="<p>Hi</p>" sandbox="" />;

describe('RdsCompAiWebPreview', () => {
  it('shows the address, a named frame and the children', () => {
    render(
      <RdsCompAiWebPreview url="https://example.com/pricing" title="Pricing preview">
        {frame}
      </RdsCompAiWebPreview>,
    );
    expect(screen.getByText('https://example.com/pricing')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Pricing preview' })).toContainElement(screen.getByTitle('Pricing page'));
  });

  it('reloads and opens the page in a new tab', () => {
    const onReload = jest.fn();
    render(<RdsCompAiWebPreview url="https://example.com" onReload={onReload} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reload preview' }));
    expect(onReload).toHaveBeenCalled();
    const open = screen.getByRole('link', { name: 'Open in a new tab' });
    expect(open).toHaveAttribute('href', 'https://example.com');
    expect(open).toHaveAttribute('target', '_blank');
    expect(open).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('hides reload without onReload and open for unsafe links', () => {
    render(<RdsCompAiWebPreview url="javascript:alert(1)" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('javascript:alert(1)')).toBeInTheDocument();
  });

  it('shows the loading state over the content', () => {
    render(
      <RdsCompAiWebPreview url="https://example.com" status="running">
        {frame}
      </RdsCompAiWebPreview>,
    );
    expect(screen.getByRole('region')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading preview')).toBeInTheDocument();
  });

  it('keeps the content inert only while loading', () => {
    const { rerender } = render(<RdsCompAiWebPreview url="https://example.com" status="running">{frame}</RdsCompAiWebPreview>);
    expect(screen.getByTitle('Pricing page').parentElement).toHaveAttribute('inert');
    rerender(<RdsCompAiWebPreview url="https://example.com">{frame}</RdsCompAiWebPreview>);
    expect(screen.getByTitle('Pricing page').parentElement).not.toHaveAttribute('inert');
  });

  it('offers no open button for mailto links', () => {
    render(<RdsCompAiWebPreview url="mailto:someone@example.com" />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('replaces the content with an error message', () => {
    render(
      <RdsCompAiWebPreview url="https://example.com" status="error" errorText="Timed out">
        {frame}
      </RdsCompAiWebPreview>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Timed out');
    expect(screen.queryByTitle('Pricing page')).not.toBeInTheDocument();
  });

  it('uses custom labels, height and root props', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <RdsCompAiWebPreview
        url="https://example.com"
        onReload={() => {}}
        height="300px"
        labels={{ reload: 'Neu laden', open: 'Öffnen' }}
        className="extra"
        data-testid="root"
        ref={ref}
      />,
    );
    expect(screen.getByRole('button', { name: 'Neu laden' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Öffnen' })).toBeInTheDocument();
    expect(screen.getByRole('region')).toHaveStyle({ height: '300px' });
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-web-preview', 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it.each([
    ['loaded', 'complete'],
    ['loading', 'running'],
    ['error', 'error'],
  ] as const)('has no accessibility violations: %s', async (_, status) => {
    const { container } = render(
      <RdsCompAiWebPreview url="https://example.com" status={status} onReload={() => {}}>
        {frame}
      </RdsCompAiWebPreview>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
