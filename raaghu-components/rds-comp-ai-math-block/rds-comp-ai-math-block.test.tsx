import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiMathBlock, { type RdsAiMathStep } from './rds-comp-ai-math-block';

const B = 'rds-comp-ai-math-block';

const STEPS: RdsAiMathStep[] = [
  { id: 'a', formula: '2x + 6 = 14', note: 'Start here.' },
  { id: 'b', formula: '2x = 8' },
  { id: 'c', formula: 'x = 4', note: 'Divide by 2.' },
];

const spoken = (container: HTMLElement) => [...container.querySelectorAll(`.${B}__hidden`)].map((node) => node.textContent);

describe('RdsCompAiMathBlock', () => {
  it('shows the steps in a real ordered list with notes and a caption', () => {
    const { container } = render(<RdsCompAiMathBlock steps={STEPS} caption="Solving for x" />);
    const list = screen.getByRole('list', { name: 'Solution steps' });
    expect(list.tagName).toBe('OL');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Divide by 2.')).toBeInTheDocument();
    expect(screen.getByRole('figure')).toHaveTextContent('Solving for x');
    expect(container.querySelector('figcaption')).toHaveTextContent('Solving for x');
  });

  it('gives each formula a spoken version and hides the visual one', () => {
    const { container } = render(<RdsCompAiMathBlock steps={STEPS} />);
    expect(spoken(container)).toEqual(['2x plus 6 equals 14', '2x equals 8', 'x equals 4']);
    expect(container.querySelector(`.${B}__visual`)).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws and reads fractions, powers, indexes, roots and symbols', () => {
    const { container } = render(
      <RdsCompAiMathBlock
        steps={[
          { id: 'q', formula: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
          { id: 'p', formula: 'a_{n+1} = a_n \\times r^3 + y^{k}' },
        ]}
      />,
    );
    expect(container.querySelector(`.${B}__frac .${B}__num`)).toHaveTextContent('−b ± √b2 − 4ac');
    expect(container.querySelector(`.${B}__frac .${B}__den`)).toHaveTextContent('2a');
    expect(container.querySelectorAll('sup')).toHaveLength(3);
    expect(container.querySelectorAll('sub')).toHaveLength(2);
    expect(spoken(container)).toEqual([
      'x equals minus b plus or minus the square root of b squared minus 4ac over 2a',
      'a sub n plus 1 equals a sub n times r cubed plus y to the power of k',
    ]);
  });

  it('uses the spoken text given on a step', () => {
    const { container } = render(<RdsCompAiMathBlock steps={[{ id: 's', formula: 'E = mc^2', spoken: 'E equals m c squared' }]} />);
    expect(spoken(container)).toEqual(['E equals m c squared']);
  });

  it('shows steps one at a time with visibleSteps', () => {
    const { rerender } = render(<RdsCompAiMathBlock steps={STEPS} visibleSteps={1} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('list')).toHaveAttribute('aria-live', 'polite');
    rerender(<RdsCompAiMathBlock steps={STEPS} visibleSteps={2} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    rerender(<RdsCompAiMathBlock steps={STEPS} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('list')).not.toHaveAttribute('aria-live');
  });

  it('uses custom labels and forwards root props', () => {
    const ref = { current: null as HTMLElement | null };
    render(<RdsCompAiMathBlock steps={STEPS} labels={{ steps: 'Lösungsschritte' }} className="extra" data-testid="root" ref={ref} />);
    expect(screen.getByRole('list', { name: 'Lösungsschritte' })).toBeInTheDocument();
    expect(screen.getByTestId('root')).toHaveClass(B, 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiMathBlock steps={[...STEPS, { id: 'f', formula: '\\frac{3}{4} + x^2', note: 'Add.' }]} caption="Example" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
