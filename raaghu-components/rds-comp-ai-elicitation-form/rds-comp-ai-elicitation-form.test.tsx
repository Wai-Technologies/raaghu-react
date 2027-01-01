import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiElicitationForm, { type RdsAiElicitationField } from './rds-comp-ai-elicitation-form';

const FIELDS: RdsAiElicitationField[] = [
  {
    name: 'repo',
    label: 'Repository',
    type: 'text',
    required: true,
    validate: (value) => (String(value).includes('/') ? undefined : 'Use owner/name'),
  },
  {
    name: 'visibility',
    label: 'Visibility',
    type: 'choice',
    options: [
      { value: 'public', label: 'Public' },
      { value: 'private', label: 'Private' },
    ],
  },
  { name: 'notify', label: 'Notify watchers', type: 'toggle' },
];

const onSend = jest.fn();
const onDecline = jest.fn();
const view = (props = {}) => (
  <RdsCompAiElicitationForm title="github" fields={FIELDS} onSend={onSend} onDecline={onDecline} {...props} />
);
const input = () => screen.getByRole('textbox', { name: /Repository/ });
const send = () => screen.getByRole('button', { name: 'Send' });

describe('RdsCompAiElicitationForm', () => {
  beforeEach(() => jest.clearAllMocks());

  it('keeps Send disabled and shows the error under the field until it is valid', () => {
    render(view());
    expect(send()).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.blur(input());
    expect(screen.getByRole('alert')).toHaveTextContent('Repository is required');
    fireEvent.change(input(), { target: { value: 'docs' } });
    expect(input()).toHaveAccessibleDescription('Use owner/name');
    fireEvent.change(input(), { target: { value: 'a/docs' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(send()).toBeEnabled();
  });

  it('sends the values of every field', () => {
    render(view({ defaultValue: { repo: 'a/b' } }));
    fireEvent.click(screen.getByRole('button', { name: 'Private' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Notify watchers' }));
    fireEvent.click(send());
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledWith({ repo: 'a/b', visibility: 'private', notify: true });
  });

  it('does not validate an empty optional field', () => {
    render(view({ fields: [{ ...FIELDS[0], required: false }] }));
    expect(send()).toBeEnabled();
    fireEvent.blur(input());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('labels fields whose names contain spaces', () => {
    render(view({ fields: [{ name: 'notify watchers', label: 'Notify watchers', type: 'toggle' }] }));
    expect(screen.getByRole('switch', { name: 'Notify watchers' })).toBeInTheDocument();
  });

  it('declines and moves focus to the announced status', () => {
    const { rerender } = render(view());
    const decline = screen.getByRole('button', { name: 'Decline' });
    decline.focus();
    fireEvent.click(decline);
    expect(onDecline).toHaveBeenCalled();
    rerender(view({ status: 'declined' }));
    expect(screen.getByRole('status')).toHaveTextContent('Declined');
    expect(screen.getByRole('status')).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Decline' })).not.toBeInTheDocument();
    expect(input()).toBeDisabled();
  });

  it('locks the form while sending', () => {
    const { container } = render(view({ defaultValue: { repo: 'a/b' }, status: 'sending' }));
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
    expect(input()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decline' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Send/ })).toBeDisabled();
  });

  it('shows Sent in place of the buttons', () => {
    render(view({ status: 'sent' }));
    expect(screen.getByRole('status')).toHaveTextContent('Sent');
    expect(screen.queryByText('Needs input')).not.toBeInTheDocument();
  });

  it('forwards root props and names the card', () => {
    const { container } = render(view({ className: 'extra', id: 'root' }));
    expect(container.firstChild).toHaveClass('rds-comp-ai-elicitation-form', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
    expect(screen.getByRole('group', { name: 'github' })).toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(view({ defaultValue: { repo: 'docs' } }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
