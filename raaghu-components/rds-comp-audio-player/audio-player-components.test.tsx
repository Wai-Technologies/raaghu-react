import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { createRef } from 'react';
import { VolumeSliderComponent, SettingsModalComponent, AudioEditionControls } from './audio-player-components';

describe('audio-player-components accessibility', () => {
  it('names the volume slider and announces a percentage', () => {
    render(
      <VolumeSliderComponent showTranscriptSlider volumeSliderRef={createRef<HTMLDivElement>()} volumeLevel={40} handleVolumeChange={jest.fn()} />
    );
    const slider = screen.getByRole('slider', { name: 'Volume' });
    expect(slider).toHaveAttribute('aria-valuetext', '40%');
  });

  it('names the playback speed slider, announces the rate and forwards modalRef', () => {
    const modalRef = createRef<HTMLDivElement>();
    render(<SettingsModalComponent showSettingsModal modalRef={modalRef} playbackSpeed={1.5} handlePlaybackSpeedChange={jest.fn()} />);
    const slider = screen.getByRole('slider', { name: 'Playback speed' });
    expect(slider).toHaveAttribute('aria-valuetext', '1.5x');
    expect(modalRef.current).toHaveClass('rds-comp-audio-player__settings-modal');
  });

  it('names the zoom slider and zoom buttons', () => {
    render(
      <AudioEditionControls
        formatTime={(t) => String(t)}
        getSelectedTimeRange={() => ({ startTime: 0, endTime: 1, selectedDuration: 1 })}
        togglePlayPause={jest.fn()}
        zoomLevel={30}
        handleZoomOut={jest.fn()}
        handleZoomIn={jest.fn()}
        handleZoomChange={jest.fn()}
      />
    );
    expect(screen.getByRole('slider', { name: 'Zoom' })).toHaveAttribute('aria-valuetext', '30%');
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play or pause' })).toBeInTheDocument();
  });
});
