import { createRef, useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsOtpInput, { type RdsOtpInputProps } from './rds-otp-input';

jest.mock('./rds-otp-input.scss', () => ({}));

const boxes = () => screen.getAllByRole('textbox') as HTMLInputElement[];
const values = () => boxes().map((box) => box.value);
const type = (index: number, char: string) => fireEvent.change(boxes()[index], { target: { value: char } });
const paste = (index: number, text: string) =>
  fireEvent.paste(boxes()[index], { clipboardData: { getData: () => text } });
const press = (index: number, key: string) => fireEvent.keyDown(boxes()[index], { key });

describe('RdsOtpInput', () => {
  describe('rendering', () => {
    it('renders 6 boxes by default and has a displayName', () => {
      render(<RdsOtpInput />);
      expect(boxes()).toHaveLength(6);
      expect(RdsOtpInput.displayName).toBe('RdsOtpInput');
    });

    it('renders `length` boxes', () => {
      render(<RdsOtpInput length={4} />);
      expect(boxes()).toHaveLength(4);
    });

    it('shows defaultValue across the boxes', () => {
      render(<RdsOtpInput length={4} defaultValue="12" />);
      expect(values()).toEqual(['1', '2', '', '']);
    });

    it('applies size, error and custom class names and forwards DOM props and ref', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <RdsOtpInput ref={ref} size="large" error className="custom" data-testid="otp" />,
      );
      const root = container.querySelector('.rds-otp-input');
      expect(root).toHaveClass('rds-otp-input--large', 'rds-otp-input--error', 'custom');
      expect(screen.getByTestId('otp')).toBe(root);
      expect(ref.current).toBe(root);
    });

    it('applies the small size class', () => {
      const { container } = render(<RdsOtpInput size="small" />);
      expect(container.querySelector('.rds-otp-input')).toHaveClass('rds-otp-input--small');
    });

    it('autofocuses the first box', () => {
      render(<RdsOtpInput autoFocus />);
      expect(boxes()[0]).toHaveFocus();
    });
  });

  describe('typing', () => {
    it('moves focus to the next box after typing', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput onChange={onChange} />);
      type(0, '1');
      expect(boxes()[0]).toHaveValue('1');
      expect(boxes()[1]).toHaveFocus();
      expect(onChange).toHaveBeenCalledWith('1');
    });

    it('ignores letters in numeric mode', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput onChange={onChange} />);
      type(0, 'a');
      expect(boxes()[0]).toHaveValue('');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('accepts letters in alphanumeric mode and rejects symbols', () => {
      render(<RdsOtpInput type="alphanumeric" />);
      type(0, 'a');
      type(1, '#');
      expect(values().slice(0, 2)).toEqual(['a', '']);
    });

    it('replaces the character when typing into a filled box', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput defaultValue="123" onChange={onChange} />);
      type(1, '29');
      expect(onChange).toHaveBeenLastCalledWith('193');
    });

    it('fills from the first empty box when a later box is typed into', () => {
      render(<RdsOtpInput />);
      type(3, '7');
      expect(values().slice(0, 2)).toEqual(['7', '']);
    });

    it('fills several boxes from autofill in the first box', () => {
      const onComplete = jest.fn();
      render(<RdsOtpInput length={4} onComplete={onComplete} />);
      type(0, '4821');
      expect(values()).toEqual(['4', '8', '2', '1']);
      expect(onComplete).toHaveBeenCalledWith('4821');
    });
  });

  describe('backspace and delete', () => {
    it('clears the current box', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput defaultValue="123" onChange={onChange} />);
      press(2, 'Backspace');
      expect(values().slice(0, 3)).toEqual(['1', '2', '']);
      expect(onChange).toHaveBeenLastCalledWith('12');
    });

    it('moves back and clears the previous box when the current one is empty', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput defaultValue="12" onChange={onChange} />);
      press(2, 'Backspace');
      expect(values().slice(0, 2)).toEqual(['1', '']);
      expect(boxes()[1]).toHaveFocus();
      expect(onChange).toHaveBeenLastCalledWith('1');
    });

    it('does nothing on Backspace in an empty first box', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput onChange={onChange} />);
      press(0, 'Backspace');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('clears the current box on Delete', () => {
      render(<RdsOtpInput defaultValue="12" />);
      press(1, 'Delete');
      expect(values().slice(0, 2)).toEqual(['1', '']);
    });

    it('clears when the browser empties the box', () => {
      render(<RdsOtpInput defaultValue="12" />);
      type(1, '');
      expect(values().slice(0, 2)).toEqual(['1', '']);
    });
  });

  describe('keyboard navigation', () => {
    it('moves with the arrow keys', () => {
      render(<RdsOtpInput />);
      boxes()[2].focus();
      press(2, 'ArrowRight');
      expect(boxes()[3]).toHaveFocus();
      press(3, 'ArrowLeft');
      expect(boxes()[2]).toHaveFocus();
    });

    it('stays put at the edges', () => {
      render(<RdsOtpInput />);
      boxes()[0].focus();
      press(0, 'ArrowLeft');
      expect(boxes()[0]).toHaveFocus();
      boxes()[5].focus();
      press(5, 'ArrowRight');
      expect(boxes()[5]).toHaveFocus();
    });

    it('jumps with Home and End', () => {
      render(<RdsOtpInput />);
      boxes()[2].focus();
      press(2, 'End');
      expect(boxes()[5]).toHaveFocus();
      press(5, 'Home');
      expect(boxes()[0]).toHaveFocus();
    });
  });

  describe('paste', () => {
    it('fills all boxes and calls onComplete exactly once', () => {
      const onComplete = jest.fn();
      render(<RdsOtpInput onComplete={onComplete} />);
      paste(0, '123456');
      expect(values()).toEqual(['1', '2', '3', '4', '5', '6']);
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledWith('123456');
      expect(boxes()[5]).toHaveFocus();
    });

    it('drops characters that are not allowed', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput onChange={onChange} />);
      paste(0, '12ab34');
      expect(values().slice(0, 5)).toEqual(['1', '2', '3', '4', '']);
      expect(onChange).toHaveBeenLastCalledWith('1234');
      expect(boxes()[4]).toHaveFocus();
    });

    it('keeps letters in alphanumeric mode', () => {
      render(<RdsOtpInput type="alphanumeric" />);
      paste(0, 'a-1 b2');
      expect(values().slice(0, 4)).toEqual(['a', '1', 'b', '2']);
    });

    it('fills from the pasted box onwards', () => {
      render(<RdsOtpInput defaultValue="12" />);
      paste(2, '3456');
      expect(values()).toEqual(['1', '2', '3', '4', '5', '6']);
    });

    it('ignores a paste with no allowed characters', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput onChange={onChange} />);
      paste(0, 'abc');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('truncates to the number of boxes', () => {
      render(<RdsOtpInput length={4} />);
      paste(0, '123456');
      expect(values()).toEqual(['1', '2', '3', '4']);
    });
  });

  describe('onComplete', () => {
    it('fires once when the last box is filled', () => {
      const onComplete = jest.fn();
      render(<RdsOtpInput length={3} onComplete={onComplete} />);
      type(0, '1');
      type(1, '2');
      expect(onComplete).not.toHaveBeenCalled();
      type(2, '3');
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledWith('123');
    });

    it('does not fire again for the same complete code', () => {
      const onComplete = jest.fn();
      render(<RdsOtpInput length={3} onComplete={onComplete} />);
      paste(0, '123');
      paste(0, '123');
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('fires again after the code changes and becomes complete again', () => {
      const onComplete = jest.fn();
      render(<RdsOtpInput length={3} onComplete={onComplete} />);
      paste(0, '123');
      press(2, 'Backspace');
      type(2, '9');
      expect(onComplete).toHaveBeenCalledTimes(2);
      expect(onComplete).toHaveBeenLastCalledWith('129');
    });
  });

  describe('controlled and uncontrolled', () => {
    it('updates the boxes when the parent changes value', () => {
      const { rerender } = render(<RdsOtpInput value="12" />);
      expect(values().slice(0, 3)).toEqual(['1', '2', '']);
      rerender(<RdsOtpInput value="1234" />);
      expect(values().slice(0, 5)).toEqual(['1', '2', '3', '4', '']);
      rerender(<RdsOtpInput value="" />);
      expect(values().every((box) => box === '')).toBe(true);
    });

    it('does not change by itself when controlled', () => {
      const onChange = jest.fn();
      render(<RdsOtpInput value="" onChange={onChange} />);
      type(0, '5');
      expect(onChange).toHaveBeenCalledWith('5');
      expect(boxes()[0]).toHaveValue('');
    });

    it('can be driven and reset by a parent', () => {
      const Harness = (props: RdsOtpInputProps) => {
        const [code, setCode] = useState('');
        return (
          <>
            <RdsOtpInput {...props} value={code} onChange={setCode} />
            <button type="button" onClick={() => setCode('')}>
              Reset
            </button>
          </>
        );
      };
      render(<Harness length={4} />);
      paste(0, '1234');
      expect(values()).toEqual(['1', '2', '3', '4']);
      fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
      expect(values()).toEqual(['', '', '', '']);
    });

    it('fires onComplete again when a reset code is entered again', () => {
      const onComplete = jest.fn();
      const { rerender } = render(<RdsOtpInput length={3} value="" onComplete={onComplete} />);
      paste(0, '123');
      rerender(<RdsOtpInput length={3} value="123" onComplete={onComplete} />);
      rerender(<RdsOtpInput length={3} value="" onComplete={onComplete} />);
      paste(0, '123');
      expect(onComplete).toHaveBeenCalledTimes(2);
    });

    it('sanitizes and truncates an incoming value', () => {
      render(<RdsOtpInput length={3} value="1a2345" />);
      expect(values()).toEqual(['1', '2', '3']);
    });
  });

  describe('mask', () => {
    it('shows dots instead of the characters', () => {
      const { container } = render(<RdsOtpInput mask defaultValue="12" />);
      const inputs = container.querySelectorAll('input');
      inputs.forEach((input) => expect(input).toHaveAttribute('type', 'password'));
    });

    it('uses plain text inputs by default', () => {
      render(<RdsOtpInput />);
      boxes().forEach((box) => expect(box).toHaveAttribute('type', 'text'));
    });
  });

  describe('disabled and error', () => {
    it('disables every box', () => {
      const { container } = render(<RdsOtpInput disabled />);
      boxes().forEach((box) => expect(box).toBeDisabled());
      expect(container.querySelector('.rds-otp-input')).toHaveClass('rds-otp-input--disabled');
    });

    it('sets aria-invalid on every box and links the helper text', () => {
      render(<RdsOtpInput error helperText="Wrong code" />);
      const helper = screen.getByText('Wrong code');
      boxes().forEach((box) => {
        expect(box).toHaveAttribute('aria-invalid', 'true');
        expect(box).toHaveAttribute('aria-describedby', helper.id);
      });
    });

    it('links helper text without error and omits aria-invalid', () => {
      render(<RdsOtpInput helperText="Enter the code" />);
      const helper = screen.getByText('Enter the code');
      boxes().forEach((box) => {
        expect(box).not.toHaveAttribute('aria-invalid');
        expect(box).toHaveAttribute('aria-describedby', helper.id);
      });
    });

    it('has no aria-describedby without helper text', () => {
      render(<RdsOtpInput />);
      boxes().forEach((box) => expect(box).not.toHaveAttribute('aria-describedby'));
    });
  });

  describe('accessibility', () => {
    it('names the group by the label', () => {
      render(<RdsOtpInput label="Verification code" />);
      expect(screen.getByRole('group', { name: 'Verification code' })).toBeInTheDocument();
    });

    it('names the group by aria-label when there is no label', () => {
      render(<RdsOtpInput aria-label="SMS code" />);
      expect(screen.getByRole('group', { name: 'SMS code' })).toBeInTheDocument();
    });

    it('gives each box an accessible name', () => {
      render(<RdsOtpInput length={3} />);
      expect(screen.getByLabelText('Digit 1 of 3')).toBe(boxes()[0]);
      expect(screen.getByLabelText('Digit 3 of 3')).toBe(boxes()[2]);
    });

    it('uses "Character" names for alphanumeric', () => {
      render(<RdsOtpInput length={2} type="alphanumeric" />);
      expect(screen.getByLabelText('Character 2 of 2')).toBe(boxes()[1]);
    });

    it('enables mobile autofill on the first box only', () => {
      render(<RdsOtpInput />);
      expect(boxes()[0]).toHaveAttribute('autocomplete', 'one-time-code');
      expect(boxes()[1]).toHaveAttribute('autocomplete', 'off');
      boxes().forEach((box) => expect(box).toHaveAttribute('inputmode', 'numeric'));
    });

    it('uses a text keyboard for alphanumeric', () => {
      render(<RdsOtpInput type="alphanumeric" />);
      expect(boxes()[0]).toHaveAttribute('inputmode', 'text');
    });

    it('has no axe violations', async () => {
      const { container } = render(<RdsOtpInput label="Verification code" helperText="Enter the 6-digit code" />);
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no axe violations in the error state', async () => {
      const { container } = render(<RdsOtpInput label="Code" error helperText="Wrong code" defaultValue="12" />);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
