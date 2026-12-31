import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiOptionList from './rds-comp-ai-option-list';

const OPTIONS = [
  { id: 'a', label: 'Alpha', description: 'First' },
  { id: 'b', label: 'Beta', description: 'Second' },
  { id: 'c', label: 'Gamma', disabled: true },
] as const;

describe('RdsCompAiOptionList', () => {
  it('commits a single choice immediately', async () => {
    const onConfirm = jest.fn();
    render(
      <RdsCompAiOptionList
        options={OPTIONS}
        aria-label="Pick one"
        onConfirm={onConfirm}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Alpha/i }));
    });
    expect(onConfirm).toHaveBeenCalledWith(['a']);
  });

  it('confirms multiple selections in option order', async () => {
    const onConfirm = jest.fn();
    render(
      <RdsCompAiOptionList
        options={OPTIONS}
        selectionMode="multiple"
        aria-label="Pick many"
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: /Beta/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Alpha/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await act(async () => {});
    expect(onConfirm).toHaveBeenCalledWith(['a', 'b']);
  });

  it('renders a receipt from choice and hides controls', () => {
    render(
      <RdsCompAiOptionList
        options={OPTIONS}
        choice={['b']}
        aria-label="Answer"
      />,
    );
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('shows nothing selected for an empty receipt', () => {
    render(<RdsCompAiOptionList options={OPTIONS} choice={[]} aria-label="Answer" />);
    expect(screen.getByText('Nothing selected')).toBeInTheDocument();
  });

  it('does not commit disabled options', () => {
    const onConfirm = jest.fn();
    render(
      <RdsCompAiOptionList options={OPTIONS} aria-label="Pick one" onConfirm={onConfirm} />,
    );
    expect(screen.getByRole('button', { name: /Gamma/i })).toBeDisabled();
  });

  it('does not take focus when it is already answered', () => {
    render(<RdsCompAiOptionList options={OPTIONS} choice={['b']} aria-label="Answer" />);
    expect(document.body).toHaveFocus();
  });

  it('moves focus to the answer after sending', async () => {
    render(<RdsCompAiOptionList options={OPTIONS} aria-label="Pick one" onConfirm={jest.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Alpha/i }));
    });
    expect(screen.getByText('Alpha').closest('.rds-comp-ai-option-list__receipt')).toHaveFocus();
  });

  it('keeps focus and shows the error when sending fails', async () => {
    const onConfirm = jest.fn().mockRejectedValue(new Error('Offline'));
    render(<RdsCompAiOptionList options={OPTIONS} aria-label="Pick one" onConfirm={onConfirm} />);
    const option = screen.getByRole('button', { name: /Alpha/i });
    option.focus();
    await act(async () => {
      fireEvent.click(option);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Offline');
    expect(option).toHaveFocus();
  });

  it('enforces the minimum and maximum number of choices', () => {
    render(
      <RdsCompAiOptionList
        options={[...OPTIONS, { id: 'd', label: 'Delta' }]}
        selectionMode="multiple"
        minSelections={2}
        maxSelections={2}
        aria-label="Pick two"
        onConfirm={jest.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: /Alpha/i }));
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: /Beta/i }));
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: /Delta/i })).toBeDisabled();
  });

  it('has displayName and passes axe', async () => {
    expect(RdsCompAiOptionList.displayName).toBe('RdsCompAiOptionList');
    const { container } = render(
      <RdsCompAiOptionList options={OPTIONS} aria-label="Pick one" onConfirm={jest.fn()} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});