import { useId, useState, type HTMLAttributes, type Ref } from 'react';
import RefreshIcon from '@mui/icons-material/Refresh';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsMenu from '../../raaghu-elements/rds-menu/rds-menu';
import './rds-comp-ai-regenerate-menu.scss';

export interface RdsAiRegenerateModel {
  id: string;
  name: string;
  detail?: string;
  disabled?: boolean;
}

export interface RdsCompAiRegenerateMenuLabels {
  trigger: string;
  option: string;
  current: string;
}

export interface RdsCompAiRegenerateMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  models: RdsAiRegenerateModel[];
  currentModelId?: string;
  onModelSelect?: (model: RdsAiRegenerateModel) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  labels?: Partial<RdsCompAiRegenerateMenuLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiRegenerateMenuLabels = {
  trigger: 'Regenerate with',
  option: 'Try again with',
  current: 'Current',
};

const RdsCompAiRegenerateMenu = ({
  models,
  currentModelId,
  onModelSelect,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiRegenerateMenuProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const menuId = useId();
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = (openProp ?? ownOpen) && !!anchor;

  const setOpen = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);
  };

  const items = models.map((model) => ({
    id: model.id,
    label: `${labels.option} ${model.name}`,
    shortcut: [model.detail, model.id === currentModelId && labels.current].filter(Boolean).join(' · '),
    disabled: model.disabled,
    onClick: () => {
      setOpen(false);
      onModelSelect?.(model);
    },
  }));

  return (
    <RdsBox {...rest} className={clsx('rds-comp-ai-regenerate-menu', className)}>
      <RdsIconButton
        ref={setAnchor}
        className="rds-comp-ai-regenerate-menu__trigger"
        size="small"
        tooltip={labels.trigger}
        icon={<RefreshIcon />}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(true)}
      />
      <RdsMenu
        id={menuId}
        className="rds-comp-ai-regenerate-menu__menu"
        anchorEl={anchor}
        open={open}
        onClose={() => setOpen(false)}
        items={items}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ list: { 'aria-label': labels.trigger } }}
      />
    </RdsBox>
  );
};

RdsCompAiRegenerateMenu.displayName = 'RdsCompAiRegenerateMenu';
export default RdsCompAiRegenerateMenu;
