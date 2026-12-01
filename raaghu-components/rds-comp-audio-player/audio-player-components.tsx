import React from "react";
import { Slider } from "@mui/material";
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import RemoveOutlinedIcon from '@mui/icons-material/RemoveOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CircleOutlinedIcon from "@mui/icons-material/CircleOutlined";

interface VolumeSliderProps {
  showTranscriptSlider: boolean;
  volumeSliderRef: React.RefObject<HTMLDivElement | null>;
  volumeLevel: number;
  handleVolumeChange: (event: Event, value: number | number[]) => void;
}

interface SettingsModalProps {
  showSettingsModal: boolean;
  /** Ref to the panel element (used by the player for outside-click detection). */
  modalRef?: React.Ref<HTMLDivElement>;
  playbackSpeed: number;
  handlePlaybackSpeedChange: (event: Event, value: number | number[]) => void;
}

interface AudioEditionControlsProps {
  formatTime: (time: number) => string;
  getSelectedTimeRange: () => { startTime: number; endTime: number; selectedDuration: number };
  togglePlayPause: () => void;
  zoomLevel: number;
  handleZoomOut: () => void;
  handleZoomIn: () => void;
  handleZoomChange: (event: Event, value: number | number[]) => void;
}

const getVolumeValueText = (value: number) => `${Math.round(value)}%`;
const getSpeedValueText = (value: number) => `${value}x`;
const getZoomValueText = (value: number) => `${Math.round(value)}%`;

export const VolumeSliderComponent: React.FC<VolumeSliderProps> = ({
  showTranscriptSlider,
  volumeSliderRef,
  volumeLevel,
  handleVolumeChange
}) => {
  if (!showTranscriptSlider) return null;

  return (
    <div ref={volumeSliderRef as React.RefObject<HTMLDivElement>} className="rds-comp-audio-player__volume-slider-container">
      <div className="rds-comp-audio-player__volume-slider">
        <VolumeUpIcon className="rds-comp-audio-player__speaker-icon" />
        <Slider
          orientation="vertical"
          aria-label="Volume"
          getAriaValueText={getVolumeValueText}
          value={volumeLevel}
          onChange={handleVolumeChange}
          min={0}
          max={100}
          sx={{
            height: 120,
            color: 'var(--rds-primary-main)',
            '& .MuiSlider-thumb': {
              width: 'var(--rds-size-md)',
              height: 'var(--rds-size-md)',
              backgroundColor: 'var(--rds-primary-main)',
              '&:hover': {
                boxShadow: '0 0 0 var(--rds-spacing-sm) var(--rds-primary-focus-ring)',
              },
            },
            '& .MuiSlider-track': {
              width: 'var(--rds-spacing-xs)',
              backgroundColor: 'var(--rds-primary-main)',
            },
            '& .MuiSlider-rail': {
              width: 'var(--rds-spacing-xs)',
              backgroundColor: 'var(--rds-neutral-300)',
            },
          }}
        />
      </div>
    </div>
  );
};

export const SettingsModalComponent: React.FC<SettingsModalProps> = ({
  showSettingsModal,
  modalRef,
  playbackSpeed,
  handlePlaybackSpeedChange
}) => {
  if (!showSettingsModal) return null;

  return (
    <div ref={modalRef} className="rds-comp-audio-player__settings-modal">
      <div className="rds-comp-audio-player__settings-header">
        <h3>Playback Speed</h3>
      </div>
      <div className="rds-comp-audio-player__settings-content">
        <div className="rds-comp-audio-player__speed-slider-container">
          <Slider
            aria-label="Playback speed"
            getAriaValueText={getSpeedValueText}
            value={playbackSpeed}
            onChange={handlePlaybackSpeedChange}
            min={0.5}
            max={2.0}
            step={0.25}
            marks={[
              { value: 0.5, label: '0.5x' },
              { value: 0.75, label: '0.75x' },
              { value: 1.0, label: '1.0x' },
              { value: 1.25, label: '1.25x' },
              { value: 1.5, label: '1.5x' },
              { value: 1.75, label: '1.75x' },
              { value: 2.0, label: '2.0x' }
            ]}
            sx={{
              color: 'var(--rds-primary-main)',
              height: 'var(--rds-spacing-sm)',
              '& .MuiSlider-thumb': {
                width: 'var(--rds-spacing-20-px)',
                height: 'var(--rds-spacing-20-px)',
                backgroundColor: 'var(--rds-primary-main)',
                '&:hover': {
                  boxShadow: '0 0 0 var(--rds-spacing-sm) var(--rds-action-hover)',
                },
              },
              '& .MuiSlider-track': {
                height: 'var(--rds-spacing-sm)',
                backgroundColor: 'var(--rds-primary-main)',
                border: 'none',
              },
              '& .MuiSlider-rail': {
                height: 'var(--rds-spacing-sm)',
                backgroundColor: 'var(--rds-neutral-300)',
              },
              '& .MuiSlider-mark': {
                backgroundColor: 'var(--rds-primary-main)',
                height: 'var(--rds-spacing-tight)',
                width: 'var(--rds-spacing-tight)',
                borderRadius: 'var(--rds-border-radius-pill)',
                '&.MuiSlider-markActive': {
                  backgroundColor: 'var(--rds-neutral-0)',
                },
              },
              '& .MuiSlider-markLabel': {
                fontSize: 'var(--rds-font-size-sm)',
                color: 'var(--rds-text-secondary)',
                marginTop: 'var(--rds-spacing-sm)',
              },
            }}
          />
        </div>
      </div>
    </div>
  );
};

export const AudioEditionControls: React.FC<AudioEditionControlsProps> = ({
  formatTime,
  getSelectedTimeRange,
  togglePlayPause,
  zoomLevel,
  handleZoomOut,
  handleZoomIn,
  handleZoomChange
}) => {
  return (
    <div className="rds-comp-audio-player__edition-controls">
      <div className="rds-comp-audio-player__edition-time-info">
        <span className="rds-comp-audio-player__edition-time">
          {formatTime(getSelectedTimeRange().startTime)} - {formatTime(getSelectedTimeRange().endTime)}
        </span>
        <span className="rds-comp-audio-player__edition-duration">
          Selected: {formatTime(getSelectedTimeRange().selectedDuration)}
        </span>
      </div>
      <div className="rds-comp-audio-player__edition-buttons">
        <button className="rds-comp-audio-player__edition-btn">
          <CircleOutlinedIcon className="rds-comp-audio-player__btn-icon" />
          <span>Trim</span>
        </button>
        <button className="rds-comp-audio-player__play-btn" onClick={togglePlayPause} aria-label="Play or pause">
          <CircleOutlinedIcon />
        </button>
        <button className="rds-comp-audio-player__edition-btn rds-comp-audio-player__edition-btn--active">
          <CircleOutlinedIcon className="rds-comp-audio-player__btn-icon" />
          <span>Delete</span>
        </button>
      </div>
      <div className="rds-comp-audio-player__edition-zoom">
        <button type="button" aria-label="Zoom out" onClick={handleZoomOut} disabled={zoomLevel <= 0}>
          <RemoveOutlinedIcon />
        </button>
        <div className="rds-comp-audio-player__zoom-slider-container">
          <Slider 
            aria-label="Zoom"
            getAriaValueText={getZoomValueText}
            max={100} 
            min={0} 
            value={zoomLevel} 
            onChange={handleZoomChange}
            size="small"
            sx={{ 
              width: '100px',
              color: 'var(--rds-primary-main)',
              '& .MuiSlider-thumb': {
                width: 'var(--rds-size-md)',
                height: 'var(--rds-size-md)',
              },
              '& .MuiSlider-track': {
                height: 'var(--rds-spacing-xs)',
              },
              '& .MuiSlider-rail': {
                height: 'var(--rds-spacing-xs)',
                opacity: 0.3,
              },
            }}
          />
        </div>
        <button type="button" aria-label="Zoom in" onClick={handleZoomIn} disabled={zoomLevel >= 100}>
          <AddOutlinedIcon />
        </button>
      </div>
    </div>
  );
};

VolumeSliderComponent.displayName = 'VolumeSliderComponent';
SettingsModalComponent.displayName = 'SettingsModalComponent';
AudioEditionControls.displayName = 'AudioEditionControls';
