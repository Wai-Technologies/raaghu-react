import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiNumberTicker from './rds-comp-ai-number-ticker';

const B = 'rds-comp-ai-number-ticker';
const columns = (container: HTMLElement) => [...container.querySelectorAll(`.${B}__column`)];
const offsets = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>(`.${B}__strip`)].map((strip) => strip.style.transform);

describe('RdsCompAiNumberTicker', () => {
  it('gives screen readers the full number and hides the single digits', () => {
    const { container } = render(<RdsCompAiNumberTicker value={12480} label="Tokens used" locale="en-US" />);
    expect(screen.getByText('Tokens used')).toBeInTheDocument();
    expect(screen.getByText('12,480')).toBeInTheDocument();
    expect(container.querySelector(`.${B}__digits`)).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders one rolling column per digit, set to that digit', () => {
    const { container } = render(<RdsCompAiNumberTicker value={305} locale="en-US" />);
    expect(columns(container)).toHaveLength(3);
    expect(offsets(container)).toEqual(['translateY(-30%)', 'translateY(0%)', 'translateY(-50%)']);
  });

  it('keeps each column and moves it when the value goes up or down', () => {
    const { container, rerender } = render(<RdsCompAiNumberTicker value={128} locale="en-US" />);
    const before = columns(container);
    rerender(<RdsCompAiNumberTicker value={192} locale="en-US" />);
    expect(columns(container)).toEqual(before);
    expect(offsets(container)).toEqual(['translateY(-10%)', 'translateY(-90%)', 'translateY(-20%)']);
    rerender(<RdsCompAiNumberTicker value={47} locale="en-US" />);
    expect(columns(container)).toEqual(before.slice(1));
    expect(screen.getByText('47')).toBeInTheDocument();
  });

  it('formats language, decimals, prefix, suffix and currency', () => {
    const { rerender } = render(<RdsCompAiNumberTicker value={1234567.891} locale="de-DE" decimals={2} />);
    expect(screen.getByText('1.234.567,89')).toBeInTheDocument();
    rerender(<RdsCompAiNumberTicker value={94.6} decimals={1} prefix="~" suffix="%" locale="en-US" />);
    expect(screen.getByText('~94.6%')).toBeInTheDocument();
    rerender(<RdsCompAiNumberTicker value={1249.5} locale="en-US" formatOptions={{ style: 'currency', currency: 'USD' }} />);
    expect(screen.getByText('$1,249.50')).toBeInTheDocument();
  });

  it('shows negative numbers with the sign as a fixed symbol', () => {
    const { container } = render(<RdsCompAiNumberTicker value={-1250} locale="en-US" />);
    expect(screen.getByText('-1,250')).toBeInTheDocument();
    expect(columns(container)).toHaveLength(4);
    expect(container.querySelector(`.${B}__symbol`)).toHaveTextContent('-');
  });

  it('falls back to the default language when the locale is not valid', () => {
    const { container } = render(<RdsCompAiNumberTicker value={5} locale="not a locale" />);
    expect(container.querySelector(`.${B}__hidden`)).toHaveTextContent('5');
  });

  it('does not crash with decimals that Intl rejects', () => {
    const { container, rerender } = render(<RdsCompAiNumberTicker value={12.345} locale="en-US" decimals={-1} />);
    expect(container.querySelector(`.${B}__hidden`)).toHaveTextContent('12');
    rerender(<RdsCompAiNumberTicker value={12.345} locale="en-US" decimals={2} formatOptions={{ maximumFractionDigits: 0 }} />);
    expect(container.querySelector(`.${B}__hidden`)).toHaveTextContent('12.345');
    rerender(<RdsCompAiNumberTicker value={1.5} locale="en-US" decimals={50} />);
    expect(container.querySelector(`.${B}__hidden`)?.textContent).toHaveLength(22);
  });

  it('rolls the digits of the chosen language', () => {
    const { container } = render(<RdsCompAiNumberTicker value={305} locale="ar-EG" />);
    expect(container.querySelector(`.${B}__hidden`)).toHaveTextContent('٣٠٥');
    expect(columns(container)).toHaveLength(3);
    expect(offsets(container)).toEqual(['translateY(-30%)', 'translateY(0%)', 'translateY(-50%)']);
    expect(container.querySelector(`.${B}__strip`)).toHaveTextContent('٠١٢٣٤٥٦٧٨٩');
  });

  it('turns off rolling with animation={false} and applies size', () => {
    const { container } = render(<RdsCompAiNumberTicker value={5} animation={false} size="large" />);
    expect(container.firstChild).toHaveClass(`${B}--static`, `${B}--large`);
  });

  it('forwards root props', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(<RdsCompAiNumberTicker value={1} className="extra" data-testid="root" ref={ref} />);
    expect(screen.getByTestId('root')).toHaveClass(B, 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiNumberTicker value={-1249.5} label="Change" locale="en-US" formatOptions={{ style: 'currency', currency: 'USD' }} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
