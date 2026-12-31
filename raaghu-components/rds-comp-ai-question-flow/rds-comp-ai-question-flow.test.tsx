import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiQuestionFlow, {
  type RdsCompAiQuestionFlowProps,
  type RdsCompAiQuestionFlowStep,
} from './rds-comp-ai-question-flow';

const STEPS: RdsCompAiQuestionFlowStep[] = [
  {
    id: 'a',
    question: 'Question A?',
    options: [
      { id: 'a1', label: 'Option A1' },
      { id: 'a2', label: 'Option A2', description: 'More about A2' },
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
  it('does not advance on single selection until Next is pressed', () => {
    setup();
    fireEvent.click(screen.getByLabelText('Option A1'));
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Question A?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('2 of 3')).toBeInTheDocument();
  });

  it('goes back, clears validation errors, and can move forward again', () => {
    setup({ defaultStepIndex: 1, defaultValue: { a: ['a1'] } });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Select an option.');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Option A1'));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Question B?' })).toBeInTheDocument();
  });

  it('retries submit after onComplete rejects', async () => {
    const onComplete = jest
      .fn()
      .mockRejectedValueOnce(new Error('Network failed'))
      .mockResolvedValueOnce(undefined);
    setup({
      defaultStepIndex: 2,
      defaultValue: { a: ['a1'], b: ['b1'], c: ['c1'] },
      onComplete,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await act(async () => {});
    expect(screen.getByRole('alert')).toHaveTextContent('Network failed');
    expect(onComplete).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await act(async () => {});
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it('uses labels.submit on the last step and custom validation copy', () => {
    setup({
      defaultStepIndex: 2,
      defaultValue: { a: ['a1'], b: ['b1'] },
      labels: {
        submit: 'Finish',
        selectAtLeast: 'Pick at least {min}.',
      },
    });
    expect(screen.getByRole('button', { name: 'Finish' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Pick at least 1.');
  });

  it('puts all single choice options in one labelled radio group', () => {
    setup();
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
    expect(screen.getByRole('radiogroup', { name: 'Question A?' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Option A2/ })).toHaveAccessibleName(/More about A2/);
  });

  it('keeps the card from hiding the question heading', () => {
    const { container } = setup();
    expect(container.firstChild).not.toHaveClass('rds-card--hide-title');
  });

  it('moves focus to the new question and describes it with the position', () => {
    setup();
    expect(document.body).toHaveFocus();
    fireEvent.click(screen.getByLabelText('Option A1'));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    const question = screen.getByRole('heading', { name: 'Question B?' });
    expect(question).toHaveFocus();
    expect(question).toHaveAccessibleDescription('2 of 3');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Question A?' })).toHaveFocus();
  });

  it('shows a summary after sending and cannot be sent twice', async () => {
    const onComplete = jest.fn();
    setup({ defaultStepIndex: 2, defaultValue: { a: ['a1'], b: ['b2'], c: ['c1'] }, onComplete });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await act(async () => {});
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Option B2')).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('disables the other options once the limit is reached', () => {
    setup({ steps: [{ ...STEPS[2], maxSelections: 1 }] });
    fireEvent.click(screen.getByLabelText('Option C1'));
    expect(screen.getByLabelText('Option C2')).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Option C1'));
    expect(screen.getByLabelText('Option C2')).toBeEnabled();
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