import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiQuestionFlow, {
  type RdsCompAiQuestionFlowProps,
  type RdsCompAiQuestionFlowStep,
} from './rds-comp-ai-question-flow';

jest.mock('./rds-comp-ai-question-flow.scss', () => ({}));

const STEPS: RdsCompAiQuestionFlowStep[] = [
  {
    id: 'a',
    question: 'Question A?',
    options: [
      { id: 'a1', label: 'Option A1' },
      { id: 'a2', label: 'Option A2' },
    ],
  },
  {
    id: 'b',
    question: 'Question B?',
    options: [
      { id: 'b1', label: 'Option B1' },
      { id: 'b2', label: 'Option B2' },
    ],
  },
  {
    id: 'c',
    question: 'Question C?',
    selectionMode: 'multiple',
    minSelections: 1,
    options: [
      { id: 'c1', label: 'Option C1' },
      { id: 'c2', label: 'Option C2' },
    ],
  },
];

const setup = (props: Partial<RdsCompAiQuestionFlowProps> = {}) =>
  render(<RdsCompAiQuestionFlow steps={STEPS} onComplete={jest.fn()} {...props} />);

describe('RdsCompAiQuestionFlow', () => {
  it('has displayName', () => {
    expect(RdsCompAiQuestionFlow.displayName).toBe('RdsCompAiQuestionFlow');
  });

  it('shows the first step counter and advances on single selection', async () => {
    setup();
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Question A?' })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Option A1'));
    await waitFor(() => expect(screen.getByText('2 of 3')).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Question B?' })).toBeInTheDocument();
  });

  it('goes back to the previous step', () => {
    setup({ defaultStepIndex: 1, defaultValue: { a: ['a1'] } });
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Question A?' })).toBeInTheDocument();
  });

  it('shows a validation message when multiple choice is below minSelections', () => {
    setup({
      defaultStepIndex: 2,
      defaultValue: { a: ['a1'], b: ['b1'] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Select at least 1 option');
  });

  it('submits multiple choice on the last step', async () => {
    const onComplete = jest.fn();
    setup({
      defaultStepIndex: 2,
      defaultValue: { a: ['a1'], b: ['b1'] },
      onComplete,
    });
    fireEvent.click(screen.getByLabelText('Option C1'));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await act(async () => {});
    expect(onComplete).toHaveBeenCalledWith({
      a: ['a1'],
      b: ['b1'],
      c: ['c1'],
    });
  });

  it('renders a receipt when choice is set', () => {
    setup({
      onComplete: undefined,
      choice: { a: ['a2'], b: ['b1'], c: ['c1', 'c2'] },
    });
    expect(screen.getByText('Question A?')).toBeInTheDocument();
    expect(screen.getByText('Option A2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });

  it('has no axe violations on the open flow', async () => {
    const { container } = setup();
    expect(await axe(container)).toHaveNoViolations();
  });
});