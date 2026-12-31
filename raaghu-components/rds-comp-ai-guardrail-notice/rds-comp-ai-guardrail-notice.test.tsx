import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiGuardrailNotice, { type RdsCompAiGuardrailNoticeProps } from './rds-comp-ai-guardrail-notice';

const ALTERNATIVES = [{ id: 'a', title: 'Recover my account', prompt: 'How do I recover my account?' }];

const setup = (props: Partial<RdsCompAiGuardrailNoticeProps> = {}) =>
  render(<RdsCompAiGuardrailNotice title="I can’t help with that" description="It breaks a rule." {...props} />);

describe('RdsCompAiGuardrailNotice', () => {
  it('announces the title and explanation without looking like an error', () => {
    setup();
    expect(screen.getByRole('status')).toHaveTextContent('I can’t help with thatIt breaks a rule.');
    expect(screen.getByRole('group', { name: 'I can’t help with that' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the policy tag only when a policy is given', () => {
    const { unmount } = setup();
    expect(screen.queryByText(/Policy:/)).not.toBeInTheDocument();
    unmount();
    setup({ policy: 'Security' });
    expect(screen.getByText('Policy: Security')).toBeInTheDocument();
  });

  it('calls back with the alternative that was clicked', () => {
    const onAlternativeClick = jest.fn();
    setup({ alternatives: ALTERNATIVES, onAlternativeClick });
    expect(screen.getByRole('group', { name: 'Try instead' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Recover my account' }));
    expect(onAlternativeClick).toHaveBeenCalledWith(ALTERNATIVES[0]);
  });

  it.each([undefined, []])('hides "Try instead" when alternatives are %j', (alternatives) => {
    setup({ alternatives });
    expect(screen.queryByText('Try instead')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('forwards root props', () => {
    const { container } = setup({ className: 'extra', id: 'root' });
    expect(container.firstChild).toHaveClass('rds-comp-ai-guardrail-notice', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = setup({ policy: 'Security', alternatives: ALTERNATIVES, onAlternativeClick: jest.fn() });
    expect(await axe(container)).toHaveNoViolations();
  });
});
