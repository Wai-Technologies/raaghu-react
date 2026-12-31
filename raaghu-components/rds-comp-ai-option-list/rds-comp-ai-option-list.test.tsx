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
      fireEvent.click(screen.getByRole('radio', { name: /Alpha/i }));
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
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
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
    expect(screen.getByRole('radio', { name: /Gamma/i })).toBeDisabled();
  });

  it('has displayName and passes axe', async () => {
    expect(RdsCompAiOptionList.displayName).toBe('RdsCompAiOptionList');
    const { container } = render(
      <RdsCompAiOptionList options={OPTIONS} aria-label="Pick one" onConfirm={jest.fn()} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});