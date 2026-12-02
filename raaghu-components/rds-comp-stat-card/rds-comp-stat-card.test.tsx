import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompStatCard from './rds-comp-stat-card';

jest.mock('./rds-comp-stat-card.scss', () => ({}));

describe('RdsCompStatCard', () => {
  describe('Basic Rendering', () => {
    it('should render component without crashing', () => {
      const { container } = render(
        <RdsCompStatCard label="Total revenue" value="$48,250" />,
      );
      expect(container.querySelector('.rds-comp-stat-card')).toBeInTheDocument();
    });

    it('should have correct displayName', () => {
      expect(RdsCompStatCard.displayName).toBe('RdsCompStatCard');
    });

    it('renders the label and value', () => {
      render(<RdsCompStatCard label="Total revenue" value="$48,250" />);
      expect(screen.getByText('Total revenue')).toBeInTheDocument();
      expect(screen.getByText('$48,250')).toBeInTheDocument();
    });

    it('applies the medium size class by default', () => {
      const { container } = render(
        <RdsCompStatCard label="Total revenue" value="$48,250" />,
      );
      expect(container.querySelector('.rds-comp-stat-card--medium')).toBeInTheDocument();
    });
  });

  describe('Trend', () => {
    it('up trend has the up class and the "Increased by …" text', () => {
      const { container } = render(
        <RdsCompStatCard
          label="Total revenue"
          value="$48,250"
          trend="up"
          trendValue="12.5%"
        />,
      );
      expect(container.querySelector('.rds-comp-stat-card__trend--up')).toBeInTheDocument();
      expect(screen.getByText('Increased by 12.5%')).toBeInTheDocument();
      expect(screen.getByText('12.5%')).toBeInTheDocument();
    });

    it('down trend has the down class and the "Decreased by …" text', () => {
      const { container } = render(
        <RdsCompStatCard
          label="Bounce rate"
          value="3.2%"
          trend="down"
          trendValue="3%"
        />,
      );
      expect(container.querySelector('.rds-comp-stat-card__trend--down')).toBeInTheDocument();
      expect(screen.getByText('Decreased by 3%')).toBeInTheDocument();
    });

    it('neutral trend has the neutral class and unchanged text', () => {
      const { container } = render(
        <RdsCompStatCard
          label="Sessions"
          value="100"
          trend="neutral"
          trendValue="0%"
        />,
      );
      expect(container.querySelector('.rds-comp-stat-card__trend--neutral')).toBeInTheDocument();
      expect(screen.getByText('Unchanged 0%')).toBeInTheDocument();
    });

    it('shows only the arrow when trend is set without trendValue', () => {
      const { container } = render(
        <RdsCompStatCard label="Total revenue" value="$48,250" trend="up" />,
      );
      expect(container.querySelector('.rds-comp-stat-card__trend--up')).toBeInTheDocument();
      expect(container.querySelector('.rds-comp-stat-card__trend-value')).not.toBeInTheDocument();
      expect(screen.getByText('Increased')).toBeInTheDocument();
    });

    it('does not render a trend element when trend is not set', () => {
      const { container } = render(
        <RdsCompStatCard label="Total revenue" value="$48,250" caption="vs last month" />,
      );
      expect(container.querySelector('.rds-comp-stat-card__trend')).not.toBeInTheDocument();
      expect(screen.getByText('vs last month')).toBeInTheDocument();
    });

    it('marks the trend arrow as decorative', () => {
      const { container } = render(
        <RdsCompStatCard
          label="Total revenue"
          value="$48,250"
          trend="up"
          trendValue="12.5%"
        />,
      );
      const icon = container.querySelector('.rds-comp-stat-card__trend-icon');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Loading', () => {
    it('shows skeletons and aria-busy when loading', () => {
      const { container } = render(
        <RdsCompStatCard label="Total revenue" value="$48,250" loading />,
      );
      const root = container.querySelector('.rds-comp-stat-card');
      expect(root).toHaveAttribute('aria-busy', 'true');
      expect(container.querySelectorAll('.rds-skeleton').length).toBeGreaterThan(0);
      expect(screen.queryByText('Total revenue')).not.toBeInTheDocument();
      expect(screen.queryByText('$48,250')).not.toBeInTheDocument();
    });

    it('does not set aria-busy when not loading', () => {
      const { container } = render(
        <RdsCompStatCard label="Total revenue" value="$48,250" />,
      );
      expect(container.querySelector('.rds-comp-stat-card')).not.toHaveAttribute('aria-busy');
    });
  });

  describe('Icon and caption', () => {
    it('renders an icon when provided', () => {
      const { container } = render(
        <RdsCompStatCard
          label="Total revenue"
          value="$48,250"
          icon={<span data-testid="stat-icon">$</span>}
        />,
      );
      expect(screen.getByTestId('stat-icon')).toBeInTheDocument();
      expect(container.querySelector('.rds-comp-stat-card__icon')).toBeInTheDocument();
    });

    it('renders the caption', () => {
      render(
        <RdsCompStatCard
          label="Total revenue"
          value="$48,250"
          caption="vs last month"
        />,
      );
      expect(screen.getByText('vs last month')).toBeInTheDocument();
    });
  });

  describe('Size', () => {
    it.each([
      ['small', '.rds-comp-stat-card--small', '.rds-comp-stat-card__value--small'],
      ['medium', '.rds-comp-stat-card--medium', '.rds-comp-stat-card__value--medium'],
      ['large', '.rds-comp-stat-card--large', '.rds-comp-stat-card__value--large'],
    ] as const)('applies the %s size classes', (size, rootSelector, valueSelector) => {
      const { container } = render(
        <RdsCompStatCard label="Total revenue" value="$48,250" size={size} />,
      );
      expect(container.querySelector(rootSelector)).toBeInTheDocument();
      expect(container.querySelector(valueSelector)).toBeInTheDocument();
    });
  });

  describe('Root props', () => {
    it('forwards className and sx to the root element', () => {
      const { container } = render(
        <RdsCompStatCard
          label="Total revenue"
          value="$48,250"
          className="extra"
          data-testid="root"
          sx={{ marginTop: '7px' }}
        />,
      );
      const root = screen.getByTestId('root');
      expect(root).toHaveClass('rds-comp-stat-card', 'extra');
      expect(root).toHaveStyle('margin-top: 7px');
      expect(container.querySelector('.rds-comp-stat-card')).toBe(root);
    });

    it('forwards ref to the root element', () => {
      const ref = React.createRef<HTMLDivElement>();
      render(<RdsCompStatCard ref={ref} label="Total revenue" value="$48,250" />);
      expect(ref.current).toBeInstanceOf(HTMLElement);
      expect(ref.current).toHaveClass('rds-comp-stat-card');
    });
  });

  describe('Accessibility', () => {
    it('has no axe accessibility violations', async () => {
      const { container } = render(
        <RdsCompStatCard
          label="Total revenue"
          value="$48,250"
          trend="up"
          trendValue="12.5%"
          caption="vs last month"
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no axe violations while loading', async () => {
      const { container } = render(
        <RdsCompStatCard label="Total revenue" value="$48,250" loading />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
