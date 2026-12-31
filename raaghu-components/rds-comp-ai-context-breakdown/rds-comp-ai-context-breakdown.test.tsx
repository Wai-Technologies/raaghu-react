import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiContextBreakdown from './rds-comp-ai-context-breakdown';

const formatTokens = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 0 });

const segments = [
  { label: 'Tools', tokens: 3_100, color: 'neutral' as const },
  { label: 'Conversation', tokens: 42_000, color: 'primary' as const },
];

const MODEL_LIMIT = 128_000;
const usedTokens = segments.reduce((sum, segment) => sum + segment.tokens, 0);

describe('RdsCompAiContextBreakdown', () => {
  it('renders segment labels and formatted token counts', () => {
    render(<RdsCompAiContextBreakdown segments={segments} limit={MODEL_LIMIT} />);
    expect(screen.getByText('Tools')).toBeInTheDocument();
    expect(screen.getByText('Conversation')).toBeInTheDocument();
    expect(screen.getByText(formatTokens(3_100))).toBeInTheDocument();
    expect(screen.getByText(formatTokens(42_000))).toBeInTheDocument();
    expect(screen.getByText('Headroom')).toBeInTheDocument();
  });

  it('computes headroom from limit minus used tokens', () => {
    render(<RdsCompAiContextBreakdown segments={segments} limit={MODEL_LIMIT} />);
    expect(screen.getByText(formatTokens(MODEL_LIMIT - usedTokens))).toBeInTheDocument();
  });

  it('applies near-limit modifier from warning threshold', () => {
    const { container } = render(
      <RdsCompAiContextBreakdown
        segments={[{ label: 'Conversation', tokens: 110_000, color: 'primary' }]}
        limit={128_000}
        warningThreshold={0.85}
      />,
    );
    expect(container.querySelector('.rds-comp-ai-context-breakdown--near-limit')).toBeInTheDocument();
  });

  it('applies over-limit modifier when used exceeds limit', () => {
    const { container } = render(
      <RdsCompAiContextBreakdown
        segments={[{ label: 'Conversation', tokens: 140_000, color: 'primary' }]}
        limit={128_000}
      />,
    );
    expect(container.querySelector('.rds-comp-ai-context-breakdown--over-limit')).toBeInTheDocument();
  });

  it('exposes a grouped summary for assistive technology', () => {
    render(<RdsCompAiContextBreakdown segments={segments} limit={MODEL_LIMIT} />);
    const region = screen.getByRole('group');
    expect(region).toHaveAttribute('aria-labelledby');
    expect(
      screen.getByText(`${formatTokens(usedTokens)} / ${formatTokens(MODEL_LIMIT)}`),
    ).toBeInTheDocument();
  });

  it('sizes each bar part against the limit so free space stays empty', () => {
    const { container } = render(<RdsCompAiContextBreakdown segments={segments} limit={100_000} />);
    const parts = container.querySelectorAll<HTMLElement>('.rds-comp-ai-context-breakdown__bar-segment');
    expect([...parts].map((part) => part.style.flexBasis)).toEqual(['3.1%', '42%']);
  });

  it('says in words when usage is near or over the limit', () => {
    const { rerender } = render(<RdsCompAiContextBreakdown segments={segments} limit={50_000} />);
    expect(screen.getByText('Near the limit')).toBeInTheDocument();
    rerender(<RdsCompAiContextBreakdown segments={segments} limit={40_000} />);
    expect(screen.getByText('Over the limit')).toBeInTheDocument();
    rerender(<RdsCompAiContextBreakdown segments={segments} limit={MODEL_LIMIT} />);
    expect(screen.queryByText(/the limit/)).not.toBeInTheDocument();
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiContextBreakdown segments={segments} limit={MODEL_LIMIT} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});