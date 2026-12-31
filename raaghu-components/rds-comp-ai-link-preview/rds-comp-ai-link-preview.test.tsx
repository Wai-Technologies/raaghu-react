import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiLinkPreview from './rds-comp-ai-link-preview';

const URL = 'https://www.react.dev/blog/react-19';

describe('RdsCompAiLinkPreview', () => {
  it('shows the title, description, site name and image', () => {
    const { container } = render(
      <RdsCompAiLinkPreview url={URL} title="React 19" description="New hooks" siteName="React" image="/a.png" imageAlt="Logo" />,
    );
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('New hooks')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Logo' })).toHaveAttribute('src', '/a.png');
    expect(container.querySelectorAll('a')).toHaveLength(1);
  });

  it('makes the card one link that opens in a new tab and says so', () => {
    render(<RdsCompAiLinkPreview url={URL} title="React 19" />);
    const link = screen.getByRole('link', { name: 'React 19 (opens in a new tab)' });
    expect(link).toHaveAttribute('href', URL);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('uses the host name as title and site when only the link is given', () => {
    render(<RdsCompAiLinkPreview url={URL} />);
    expect(screen.getByRole('link', { name: /^react\.dev/ })).toBeInTheDocument();
    expect(screen.getAllByText('react.dev')).toHaveLength(2);
  });

  it('hides a decorative image from screen readers', () => {
    const { container } = render(<RdsCompAiLinkPreview url={URL} image="/a.png" />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('hides the image area when the image does not load', () => {
    const { container, rerender } = render(<RdsCompAiLinkPreview url={URL} image="/broken.png" />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    rerender(<RdsCompAiLinkPreview url={URL} image="/other.png" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/other.png');
  });

  it('shows a loading state', () => {
    const { container } = render(<RdsCompAiLinkPreview url={URL} title="React 19" loading />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading link preview');
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows an unsafe link as plain text that cannot be clicked', () => {
    render(<RdsCompAiLinkPreview url="javascript:alert(1)" title="Bad" />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('Bad')).toBeInTheDocument();
    expect(screen.getByText('javascript:alert(1)')).toBeInTheDocument();
  });

  it('supports orientation, labels and root props', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <RdsCompAiLinkPreview
        url={URL}
        title="React 19"
        orientation="horizontal"
        labels={{ newTab: 'new window' }}
        className="extra"
        data-testid="root"
        ref={ref}
      />,
    );
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-link-preview--horizontal', 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
    expect(screen.getByRole('link', { name: 'React 19 (new window)' })).toBeInTheDocument();
  });

  it.each([
    ['full', { title: 'React 19', description: 'New hooks', image: '/a.png', imageAlt: 'Logo' }],
    ['only link', {}],
    ['loading', { loading: true }],
  ])('has no accessibility violations: %s', async (_, props) => {
    const { container } = render(<RdsCompAiLinkPreview url={URL} {...props} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violations for an unsafe link', async () => {
    const { container } = render(<RdsCompAiLinkPreview url="javascript:alert(1)" title="Bad" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
