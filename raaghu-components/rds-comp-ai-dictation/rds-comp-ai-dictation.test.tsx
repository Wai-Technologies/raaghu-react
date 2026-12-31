import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiDictation from './rds-comp-ai-dictation';

const handlers = () => ({
  onAttach: jest.fn(),
  onSend: jest.fn(),
  onStartRecording: jest.fn(),
  onStopRecording: jest.fn(),
});

describe('RdsCompAiDictation', () => {
  it('starts voice input from the mic control in the ready state', () => {
    const { onStartRecording, onStopRecording } = handlers();
    render(<RdsCompAiDictation status="ready" defaultValue="" onStartRecording={onStartRecording} onStopRecording={onStopRecording} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start voice input' }));
    expect(onStartRecording).toHaveBeenCalledTimes(1);
  });

  it('fires attach and send in the ready state', () => {
    const { onAttach, onSend, onStartRecording, onStopRecording } = handlers();
    render(
      <RdsCompAiDictation
        status="ready"
        defaultValue="Draft text"
        onAttach={onAttach}
        onSend={onSend}
        onStartRecording={onStartRecording}
        onStopRecording={onStopRecording}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add attachment' }));
    expect(onAttach).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(onSend).toHaveBeenCalledWith('Draft text');
  });

  it('keeps send disabled until there is text', () => {
    const { onSend, onStartRecording, onStopRecording } = handlers();
    render(
      <RdsCompAiDictation status="ready" defaultValue="" onSend={onSend} onStartRecording={onStartRecording} onStopRecording={onStopRecording} />,
    );
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hi' } });
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });

  it('sends on Enter and keeps Shift+Enter as a new line', () => {
    const { onSend, onStartRecording, onStopRecording } = handlers();
    render(
      <RdsCompAiDictation
        status="ready"
        defaultValue="Hello"
        onSend={onSend}
        onStartRecording={onStartRecording}
        onStopRecording={onStopRecording}
      />,
    );
    const field = screen.getByRole('textbox');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledWith('Hello');
    onSend.mockClear();
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('stops recording from the stop control', () => {
    const { onStopRecording } = handlers();
    render(<RdsCompAiDictation status="recording" recordingSeconds={12} onStopRecording={onStopRecording} />);
    expect(screen.getByRole('status', { name: 'Recording 0:12' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Stop voice input' }));
    expect(onStopRecording).toHaveBeenCalledTimes(1);
  });

  it('shows transcribing visuals and disables attach and send', () => {
    const { onAttach, onSend, onStopRecording } = handlers();
    render(
      <RdsCompAiDictation
        status="transcribing"
        onAttach={onAttach}
        onSend={onSend}
        onStartRecording={jest.fn()}
        onStopRecording={onStopRecording}
      />,
    );
    expect(screen.getByRole('status', { name: 'Transcribing' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stop voice input' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add attachment' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Add attachment' }));
    expect(onAttach).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Stop voice input' }));
    expect(onStopRecording).toHaveBeenCalledTimes(1);
  });

  it('shows error and blocked messages', () => {
    const { onStartRecording, onStopRecording } = handlers();
    const { rerender } = render(
      <RdsCompAiDictation status="error" errorMessage="Mic failed" onStartRecording={onStartRecording} onStopRecording={onStopRecording} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Mic failed');
    expect(screen.getByRole('textbox')).toBeEnabled();
    rerender(
      <RdsCompAiDictation status="blocked" onStartRecording={onStartRecording} onStopRecording={onStopRecording} />,
    );
    expect(screen.getByText('Microphone access is blocked. Allow the microphone in your browser settings.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start voice input' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Start voice input' }));
    expect(onStartRecording).not.toHaveBeenCalled();
  });

  it('shows not supported without a composer field', () => {
    render(<RdsCompAiDictation status="not-supported" />);
    expect(screen.getByText('Voice dictation is not supported in this browser.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start voice input' })).not.toBeInTheDocument();
  });

  it('updates controlled text', () => {
    const onChange = jest.fn();
    const { onStartRecording, onStopRecording } = handlers();
    render(
      <RdsCompAiDictation
        status="ready"
        value="Hello"
        onChange={onChange}
        onStartRecording={onStartRecording}
        onStopRecording={onStopRecording}
      />,
    );
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hello team' } });
    expect(onChange).toHaveBeenCalledWith('Hello team');
  });

  it('has no accessibility violations across states', async () => {
    const h = handlers();
    const { container, rerender } = render(<RdsCompAiDictation status="ready" {...h} onAttach={h.onAttach} onSend={h.onSend} />);
    expect(await axe(container)).toHaveNoViolations();
    rerender(<RdsCompAiDictation status="recording" recordingSeconds={3} onStopRecording={h.onStopRecording} />);
    expect(await axe(container)).toHaveNoViolations();
    rerender(<RdsCompAiDictation status="transcribing" {...h} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});