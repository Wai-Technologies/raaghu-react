import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiEditMessage, { type RdsCompAiEditMessageProps } from './rds-comp-ai-edit-message';

const setup = (props: Partial<RdsCompAiEditMessageProps> = {}) =>
  render(
    <RdsCompAiEditMessage
      value="Hello"
      editing={false}
      onEdit={jest.fn()}
      onSave={jest.fn()}
      onCancel={jest.fn()}
      {...props}
    />,
  );

const Controlled = () => {
  const [value, setValue] = useState('Hello');
  const [editing, setEditing] = useState(false);
  return (
    <RdsCompAiEditMessage
      value={value}
      editing={editing}
      onEdit={() => setEditing(true)}
      onSave={(next) => {
        setValue(next);
        setEditing(false);
      }}
      onCancel={() => setEditing(false)}
    />
  );
};

const input = () => screen.getByRole('textbox', { name: 'Edit your message' });
const button = (name: string) => screen.getByRole('button', { name });

describe('RdsCompAiEditMessage', () => {
  it('shows the sent message and starts editing', () => {
    const onEdit = jest.fn();
    setup({ onEdit });
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    fireEvent.click(button('Edit message'));
    expect(onEdit).toHaveBeenCalled();
  });

  it('reports changes and saves the new text', () => {
    const onChange = jest.fn();
    const onSave = jest.fn();
    setup({ editing: true, onChange, onSave });
    fireEvent.change(input(), { target: { value: 'Hi there' } });
    expect(onChange).toHaveBeenCalledWith('Hi there');
    fireEvent.click(button('Send'));
    expect(onSave).toHaveBeenCalledWith('Hi there');
  });

  it('disables Send for empty or blank text', () => {
    setup({ editing: true });
    fireEvent.change(input(), { target: { value: '   ' } });
    expect(button('Send')).toBeDisabled();
  });

  it('shows the replies note only when there are replies', () => {
    const { unmount } = setup({ editing: true });
    expect(screen.queryByText(/new version/)).not.toBeInTheDocument();
    unmount();
    setup({ editing: true, replyCount: 1 });
    expect(screen.getByText('Sending starts a new version; 1 reply stays on the old one')).toBeInTheDocument();
  });

  it('moves focus into the text area and back, and Escape discards the draft', () => {
    render(<Controlled />);
    fireEvent.click(button('Edit message'));
    expect(input()).toHaveFocus();
    fireEvent.change(input(), { target: { value: 'Draft' } });
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(button('Edit message')).toHaveFocus();
    fireEvent.click(button('Edit message'));
    expect(input()).toHaveValue('Hello');
  });

  it('forwards root props', () => {
    const { container } = setup({ className: 'extra', id: 'root' });
    expect(container.firstChild).toHaveClass('rds-comp-ai-edit-message', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it.each([false, true])('has no accessibility violations (editing: %s)', async (editing) => {
    const { container } = setup({ editing, replyCount: 2 });
    expect(await axe(container)).toHaveNoViolations();
  });
});
