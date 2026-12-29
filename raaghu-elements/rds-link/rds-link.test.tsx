import React, { type ComponentProps } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsLink from './rds-link';

const RouterLink = ({ to, children, ...props }: ComponentProps<'a'> & { to: string }) => (
  <a {...props} href={to}>{children}</a>
);

describe('RdsLink', () => {
  it('renders an underlined anchor with its href', () => {
    render(<RdsLink href="/docs">Docs</RdsLink>);
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/docs');
    expect(link).toHaveClass('rds-link', 'rds-link--palette', 'MuiLink-underlineAlways');
  });

  it('forwards className, ref and DOM props', () => {
    const ref = React.createRef<HTMLAnchorElement>();
    render(<RdsLink href="/docs" className="custom" data-testid="link" ref={ref}>Docs</RdsLink>);
    expect(screen.getByTestId('link')).toHaveClass('rds-link', 'custom');
    expect(ref.current).toBe(screen.getByTestId('link'));
  });

  it('adds size and color classes only when they apply', () => {
    render(<RdsLink href="/docs" size="large" color="inherit">Docs</RdsLink>);
    const link = screen.getByRole('link');
    expect(link).toHaveClass('rds-link--large');
    expect(link).not.toHaveClass('rds-link--palette');
  });

  it.each(['primary', 'secondary', 'error', 'info', 'success', 'warning'] as const)('colors %s links from its link token', color => {
    render(<RdsLink href="/a" color={color}>Docs</RdsLink>);
    expect(screen.getByRole('link')).toHaveStyle({ color: `var(--rds-link-color-${color})` });
  });

  it('lets sx override the token color', () => {
    render(<RdsLink href="/a" sx={{ color: 'var(--rds-color-black)' }}>Docs</RdsLink>);
    expect(screen.getByRole('link')).toHaveStyle({ color: 'var(--rds-color-black)' });
  });

  it('opens external links safely in a new tab and announces it', () => {
    render(<RdsLink href="https://example.com" external rel="author">Example</RdsLink>);
    const link = screen.getByRole('link', { name: 'Example (opens in new tab)' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'author noopener noreferrer');
    expect(link.querySelector('.rds-link__icon--end svg')).toBeInTheDocument();
  });

  it('lets an external link change the label and hide the icon', () => {
    render(<RdsLink href="https://example.com" external externalLabel="new window" endIcon={null}>Example</RdsLink>);
    const link = screen.getByRole('link', { name: 'Example (new window)' });
    expect(link.querySelector('.rds-link__icon')).not.toBeInTheDocument();
  });

  it('hides decorative icons from the accessible name', () => {
    render(<RdsLink href="/docs" startIcon={<span>start</span>} endIcon={<span>end</span>}>Docs</RdsLink>);
    expect(screen.getByRole('link', { name: 'Docs' })).toBeInTheDocument();
  });

  it('renders a router link through `component`', () => {
    render(<RdsLink component={RouterLink} to="/users">Users</RdsLink>);
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/users');
  });

  it('is focusable from the keyboard and follows clicks', async () => {
    const onClick = jest.fn(event => event.preventDefault());
    render(<RdsLink href="/docs" onClick={onClick}>Docs</RdsLink>);
    await userEvent.tab();
    expect(screen.getByRole('link')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not navigate, focus or call onClick when disabled', async () => {
    const onClick = jest.fn();
    render(<RdsLink href="https://example.com" external disabled onClick={onClick}>Docs</RdsLink>);
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('href');
    expect(link).not.toHaveAttribute('target');
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(link).not.toHaveFocus();
  });

  it('does not mount a router link when disabled', () => {
    render(<RdsLink component={RouterLink} to="/users" disabled>Users</RdsLink>);
    expect(screen.getByRole('link')).not.toHaveAttribute('href');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <p>
        <RdsLink href="/docs">Docs</RdsLink>
        <RdsLink href="https://example.com" external>Example</RdsLink>
        <RdsLink href="/later" disabled>Later</RdsLink>
      </p>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
