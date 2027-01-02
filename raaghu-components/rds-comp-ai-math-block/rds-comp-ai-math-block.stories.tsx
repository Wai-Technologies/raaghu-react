import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiMathBlock, { type RdsAiMathStep, type RdsCompAiMathBlockProps } from './rds-comp-ai-math-block';

const EQUATION: RdsAiMathStep[] = [
  { id: 's1', formula: '2x + 6 = 14' },
  { id: 's2', formula: '2x = 14 - 6' },
  { id: 's3', formula: '2x = 8' },
  { id: 's4', formula: 'x = 4' },
];

const NOTES = ['Start with the equation.', 'Subtract 6 from both sides.', 'Simplify the right side.', 'Divide both sides by 2.'];

const Appearing = (args: RdsCompAiMathBlockProps) => {
  const [count, setCount] = useState(1);
  useEffect(() => {
    const timer = window.setInterval(() => setCount((current) => (current >= args.steps.length ? 1 : current + 1)), 1500);
    return () => window.clearInterval(timer);
  }, [args.steps.length]);
  return <RdsCompAiMathBlock {...args} visibleSteps={count} />;
};

const meta: Meta<typeof RdsCompAiMathBlock> = {
  title: 'Components/AI Assistant/Math Block',
  component: RdsCompAiMathBlock,
  parameters: {
    layout: 'padded',
    status: { type: 'beta' },
    docs: {
      description: {
        component:
          'Formulas use a small LaTeX-style syntax with no extra library: `\\frac{a}{b}`, `x^2` or `x^{n+1}`, `a_1` or `a_{ij}`, `\\sqrt{x}`, and symbols such as `\\times`, `\\div`, `\\pm`, `\\le`, `\\ge`, `\\neq`, `\\approx` and `\\pi`. Each formula also gets a spoken version for screen readers; pass `spoken` on a step to replace it.',
      },
    },
  },
  tags: ['autodocs'],
  args: { steps: EQUATION, caption: 'Solving 2x + 6 = 14', labels: { steps: 'Solution steps' } },
  argTypes: {
    steps: { control: 'object', description: 'Steps: `id`, `formula`, optional `note` and optional `spoken` text for screen readers.' },
    visibleSteps: { control: 'number', description: 'Shows only the first N steps, so steps can appear one at a time. Leave empty to show all.' },
    caption: { control: 'text', description: 'Caption shown under the steps.' },
    labels: { control: 'object', description: 'Replaces the built-in text, for translation.' },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiMathBlock>;

export const Default: Story = {};

export const WithNotes: Story = {
  args: { steps: EQUATION.map((step, index) => ({ ...step, note: NOTES[index] })) },
};

export const StepsAppearing: Story = {
  args: { steps: EQUATION.map((step, index) => ({ ...step, note: NOTES[index] })) },
  render: (args) => <Appearing {...args} />,
};

export const FractionsAndPowers: Story = {
  args: {
    caption: 'Area and the quadratic formula',
    steps: [
      { id: 'f1', formula: 'A = \\pi r^2', note: 'Area of a circle.' },
      { id: 'f2', formula: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}', note: 'Quadratic formula.' },
      { id: 'f3', formula: 'a_{n+1} = a_n \\times r', note: 'Next term of a geometric sequence.' },
      { id: 'f4', formula: '\\frac{3}{4} + \\frac{1}{8} = \\frac{7}{8}' },
    ],
  },
};

export const LongFormula: Story = {
  args: {
    caption: 'Expanding a polynomial',
    steps: [
      { id: 'l1', formula: '(x + 1)^5 = x^5 + 5x^4 + 10x^3 + 10x^2 + 5x + 1 + 0 \\times (x^6 + x^7 + x^8 + x^9 + x^{10})' },
      { id: 'l2', formula: 'x^5 + 5x^4 + 10x^3 + 10x^2 + 5x + 1' },
    ],
  },
};
