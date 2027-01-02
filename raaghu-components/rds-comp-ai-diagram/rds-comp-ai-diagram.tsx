import { useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CloseFullscreenIcon from '@mui/icons-material/CloseFullscreen';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import RemoveIcon from '@mui/icons-material/Remove';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsModal from '../../raaghu-elements/rds-modal/rds-modal';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-diagram.scss';

export interface RdsCompAiDiagramLabels {
  diagram: string;
  zoomIn: string;
  zoomOut: string;
  reset: string;
  fullScreen: string;
  exitFullScreen: string;
  zoom: string;
}

export interface RdsCompAiDiagramProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title'> {
  children?: ReactNode;
  title?: string;
  description?: string;
  defaultZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  zoomStep?: number;
  controls?: boolean;
  defaultFullScreen?: boolean;
  onZoomChange?: (zoom: number) => void;
  labels?: Partial<RdsCompAiDiagramLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiDiagramLabels = {
  diagram: 'Diagram',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  reset: 'Reset zoom',
  fullScreen: 'Full screen',
  exitFullScreen: 'Exit full screen',
  zoom: 'Zoom',
};

const B = 'rds-comp-ai-diagram';

const RdsCompAiDiagram = ({
  children,
  title,
  description,
  defaultZoom = 1,
  minZoom = 0.5,
  maxZoom = 3,
  zoomStep = 0.25,
  controls = true,
  defaultFullScreen = false,
  onZoomChange,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiDiagramProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const clamp = (value: number) => Math.min(maxZoom, Math.max(minZoom, Math.round(value * 100) / 100));
  const [zoom, setZoom] = useState(() => clamp(defaultZoom));
  const [fullScreen, setFullScreen] = useState(defaultFullScreen);
  const descriptionId = useId();
  const drag = useRef<{ x: number; y: number; left: number; top: number }>(undefined);

  const change = (value: number) => {
    const next = clamp(value);
    setZoom(next);
    onZoomChange?.(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === '+' || event.key === '=') change(zoom + zoomStep);
    else if (event.key === '-') change(zoom - zoomStep);
    else if (event.key === '0') change(defaultZoom);
    else return;
    event.preventDefault();
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const element = event.currentTarget;
    drag.current = { x: event.clientX, y: event.clientY, left: element.scrollLeft, top: element.scrollTop };
    element.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    event.currentTarget.scrollLeft = start.left - (event.clientX - start.x);
    event.currentTarget.scrollTop = start.top - (event.clientY - start.y);
  };

  const frame = (inModal: boolean) => (
    <>
      {(controls || (title && !inModal)) && (
        <RdsBox className={`${B}__bar`}>
          {title && !inModal && (
            <RdsTypography component="span" className={`${B}__title`}>
              {title}
            </RdsTypography>
          )}
          {controls && (
            <RdsBox className={`${B}__controls`} role="group" aria-label={labels.zoom}>
              <RdsIconButton size="small" aria-label={labels.zoomOut} icon={<RemoveIcon />} disabled={zoom <= minZoom} onClick={() => change(zoom - zoomStep)} />
              <RdsTypography component="span" role="status" className={`${B}__level`}>
                {Math.round(zoom * 100)}%
              </RdsTypography>
              <RdsIconButton size="small" aria-label={labels.zoomIn} icon={<AddIcon />} disabled={zoom >= maxZoom} onClick={() => change(zoom + zoomStep)} />
              <RdsIconButton size="small" aria-label={labels.reset} icon={<RestartAltIcon />} onClick={() => change(defaultZoom)} />
              <RdsIconButton
                size="small"
                aria-label={inModal ? labels.exitFullScreen : labels.fullScreen}
                icon={inModal ? <CloseFullscreenIcon /> : <OpenInFullIcon />}
                onClick={() => setFullScreen(!inModal)}
              />
            </RdsBox>
          )}
        </RdsBox>
      )}
      <RdsBox
        role="region"
        tabIndex={0}
        aria-label={title ?? labels.diagram}
        aria-describedby={description ? descriptionId : undefined}
        className={`${B}__viewport`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = undefined)}
        onPointerCancel={() => (drag.current = undefined)}
      >
        {inModal === fullScreen && (
          <RdsBox className={`${B}__content`} style={{ zoom }}>
            {children}
          </RdsBox>
        )}
      </RdsBox>
    </>
  );

  return (
    <RdsBox {...rest} className={clsx(B, className)}>
      <RdsCard variant="outlined" showIndicator={false} className={`${B}__card`}>
        {frame(false)}
        {description && (
          <span id={descriptionId} className={`${B}__hidden`}>
            {description}
          </span>
        )}
      </RdsCard>
      <RdsModal
        open={fullScreen}
        onClose={() => setFullScreen(false)}
        title={title ?? labels.diagram}
        hideCloseButton
        fullScreen
        className={`${B}__modal`}
      >
        {frame(true)}
      </RdsModal>
    </RdsBox>
  );
};

RdsCompAiDiagram.displayName = 'RdsCompAiDiagram';
export default RdsCompAiDiagram;
