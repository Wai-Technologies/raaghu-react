import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiMessageActions from '../rds-comp-ai-message-actions/rds-comp-ai-message-actions';
import RdsCompAiFeedbackDialog, { type RdsCompAiFeedbackDialogProps } from './rds-comp-ai-feedback-dialog';

const setup = (props: Partial<RdsCompAiFeedbackDialogProps> = {}) =>
  render(<RdsCompAiFeedbackDialog open onClose={jest.fn()} onSubmit={jest.fn()} {...props} />);

const WithActions = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <RdsCompAiMessageActions actions={['dislike']} onReactionChange={(reaction) => setOpen(reaction === 'dislike')} />
      <RdsCompAiFeedbackDialog open={open} onClose={() => setOpen(false)} onSubmit={jest.fn()} />
    </>
  );
};

const button = (name: string) => screen.getByRole('button', { name });

describe('RdsCompAiFeedbackDialog', () => {
  it('submits the pressed reasons and the trimmed note', () => {
    const onSubmit = jest.fn();
    setup({ onSubmit });
    fireEvent.click(button('Not factual'));
    fireEvent.click(button('Too long'));
    fireEvent.click(button('Unsafe'));
    fireEvent.click(button('Unsafe'));
    expect(button('Not factual')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Unsafe')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: ' Wrong dates ' } });
    fireEvent.click(button('Send feedback'));
    expect(onSubmit).toHaveBeenCalledWith({ reasons: ['Not factual', 'Too long'], note: 'Wrong dates' });
  });

  it('takes reasons and text through props', () => {
    setup({ reasons: ['Outdated'], labels: { title: 'Tell us why', submit: 'Send' } });
    expect(screen.getByRole('dialog', { name: 'Tell us why' })).toBeInTheDocument();
    expect(button('Outdated')).toBeInTheDocument();
    expect(button('Send')).toBeInTheDocument();
  });

  it('disables Submit while sending', () => {
    setup({ loading: true });
    expect(screen.getByRole('button', { name: /Send feedback/ })).toBeDisabled();
  });

  it('replaces the form with an announced thank-you message', () => {
    setup({ submitted: true });
    expect(screen.getByRole('status')).toHaveTextContent('Thanks for your feedback.');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('closes with Escape and returns focus to the dislike button', async () => {
    render(<WithActions />);
    const dislike = button('Dislike');
    dislike.focus();
    fireEvent.click(dislike);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(dislike).toHaveFocus();
  });

  it('forwards className to the root', () => {
    setup({ className: 'extra' });
    expect(document.querySelector('.rds-comp-ai-feedback-dialog')).toHaveClass('extra');
  });

  it.each([false, true])('has no accessibility violations (submitted: %s)', async (submitted) => {
    setup({ submitted });
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });
});
