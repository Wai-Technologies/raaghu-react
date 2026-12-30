import { useState, type HTMLAttributes, type ReactElement, type Ref } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import RefreshIcon from '@mui/icons-material/Refresh';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import ThumbDownOutlinedIcon from '@mui/icons-material/ThumbDownOutlined';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import { Box, CircularProgress } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsIconButton, { type RdsIconButtonProps } from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsMenu, { type RdsMenuItem } from '../../raaghu-elements/rds-menu/rds-menu';
import RdsTooltip from '../../raaghu-elements/rds-tooltip/rds-tooltip';
import { useCopy } from '../ai-shared/use-copy';
import './rds-comp-ai-message-actions.scss';

export type RdsAiMessageAction = 'copy' | 'like' | 'dislike' | 'regenerate' | 'more';

export type RdsAiReaction = 'like' | 'dislike' | null;

export interface RdsCompAiMessageActionsLabels {
  group: string;
  copy: string;
  copied: string;
  like: string;
  dislike: string;
  regenerate: string;
  regenerating: string;
  more: string;
}

export interface RdsCompAiMessageActionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onCopy'> {
  actions?: RdsAiMessageAction[];
  copyText?: string;
  onCopy?: () => void;
  reaction?: RdsAiReaction;
  defaultReaction?: RdsAiReaction;
  onReactionChange?: (reaction: RdsAiReaction) => void;
  regenerating?: boolean;
  onRegenerate?: () => void;
  menuItems?: RdsMenuItem[];
  labels?: Partial<RdsCompAiMessageActionsLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiMessageActionsLabels = {
  group: 'Message actions',
  copy: 'Copy',
  copied: 'Copied',
  like: 'Like',
  dislike: 'Dislike',
  regenerate: 'Regenerate',
  regenerating: 'Regenerating',
  more: 'More',
};

const ALL_ACTIONS: RdsAiMessageAction[] = ['copy', 'like', 'dislike', 'regenerate', 'more'];

type ActionProps = RdsIconButtonProps & { label: string; icon: ReactElement };

const Action = ({ label, className, ...props }: ActionProps) => (
  <RdsTooltip title={props['aria-expanded'] ? '' : label}>
    <RdsIconButton
      {...props}
      className={clsx('rds-comp-ai-message-actions__button', className)}
      size="small"
      aria-label={label}
    />
  </RdsTooltip>
);

const RdsCompAiMessageActions = ({
  actions = ALL_ACTIONS,
  copyText,
  onCopy,
  reaction: reactionProp,
  defaultReaction = null,
  onReactionChange,
  regenerating = false,
  onRegenerate,
  menuItems,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiMessageActionsProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const { copied, copy } = useCopy();
  const [ownReaction, setOwnReaction] = useState(defaultReaction);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const reaction = reactionProp === undefined ? ownReaction : reactionProp;

  const react = (value: 'like' | 'dislike') => {
    const next = reaction === value ? null : value;
    setOwnReaction(next);
    onReactionChange?.(next);
  };

  const handleCopy = async () => {
    if (await copy(copyText)) onCopy?.();
  };

  const items = menuItems?.map((item) => ({
    ...item,
    onClick: (event: Parameters<NonNullable<RdsMenuItem['onClick']>>[0]) => {
      setAnchor(null);
      item.onClick?.(event);
    },
  }));

  return (
    <Box
      role="group"
      aria-label={labels.group}
      {...rest}
      ref={ref}
      className={clsx('rds-comp-ai-message-actions', className)}
      sx={sx}
    >
      {actions.includes('copy') && (
        <Action label={labels.copy} icon={copied ? <CheckIcon /> : <ContentCopyIcon />} onClick={handleCopy} />
      )}
      {actions.includes('like') && (
        <Action
          label={labels.like}
          icon={reaction === 'like' ? <ThumbUpIcon /> : <ThumbUpOutlinedIcon />}
          aria-pressed={reaction === 'like'}
          onClick={() => react('like')}
        />
      )}
      {actions.includes('dislike') && (
        <Action
          label={labels.dislike}
          icon={reaction === 'dislike' ? <ThumbDownIcon /> : <ThumbDownOutlinedIcon />}
          aria-pressed={reaction === 'dislike'}
          onClick={() => react('dislike')}
        />
      )}
      {actions.includes('regenerate') && (
        <Action
          label={regenerating ? labels.regenerating : labels.regenerate}
          icon={
            regenerating ? (
              <CircularProgress size="var(--rds-font-size-md)" color="inherit" aria-hidden="true" />
            ) : (
              <RefreshIcon />
            )
          }
          aria-disabled={regenerating || undefined}
          onClick={regenerating ? undefined : onRegenerate}
        />
      )}
      {actions.includes('more') && !!items?.length && (
        <>
          <Action
            label={labels.more}
            icon={<MoreHorizIcon />}
            aria-haspopup="menu"
            aria-expanded={!!anchor}
            onClick={(event) => setAnchor(event.currentTarget)}
          />
          <RdsMenu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} items={items} />
        </>
      )}
      <span className="rds-comp-ai-message-actions__status" role="status">
        {copied ? labels.copied : regenerating ? labels.regenerating : ''}
      </span>
    </Box>
  );
};

RdsCompAiMessageActions.displayName = 'RdsCompAiMessageActions';
export default RdsCompAiMessageActions;
