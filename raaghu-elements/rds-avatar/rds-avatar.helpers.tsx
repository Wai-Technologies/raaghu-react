import React from 'react';
import { Avatar as MuiAvatar, type AvatarProps } from '@mui/material';
import Box from '@mui/material/Box';
import { joinClassNames, type RdsStylingProps } from '../shared/utils/styling-props';

export const sizeStyles = {
  smallest: { width: 'var(--rds-size-lg)', height: 'var(--rds-size-lg)', fontSize: 'var(--rds-spacing-9-px)' },
  small: { width: 'var(--rds-size-xl)', height: 'var(--rds-size-xl)', fontSize: 'var(--rds-spacing-11-px)' },
  medium: { width: 'var(--rds-spacing-40-px)', height: 'var(--rds-spacing-40-px)', fontSize: 'var(--rds-font-size-sm)' },
  large: { width: 'var(--rds-spacing-2xl)', height: 'var(--rds-spacing-2xl)', fontSize: 'var(--rds-font-size-lg)' },
  largest: { width: 'var(--rds-size-3xl)', height: 'var(--rds-size-3xl)', fontSize: '1.3125rem' },
};

export const overflowFontSize: Record<string, string> = {
  smallest: 'var(--rds-spacing-sm)',
  small: 'var(--rds-spacing-11-px)',
  medium: 'var(--rds-font-size-sm)',
  large: 'var(--rds-font-size-md)',
  largest: 'var(--rds-font-size-lg)',
};

const overlapOffsets: Record<string, number> = {
  smallest: -12,
  small: -14,
  medium: -16,
  large: -20,
  largest: -26,
};

type AvatarSize = keyof typeof sizeStyles;

/** Status-dot scale per avatar size (same values as the `--dot-scale` size modifiers in rds-avatar.scss). */
const dotScale: Record<AvatarSize, number> = {
  smallest: 0.6,
  small: 0.8,
  medium: 1,
  large: 1.2,
  largest: 1.6,
};

export function getAvatarModifierClasses(
  size: AvatarSize,
  activityRing: boolean,
  activeDotTop: boolean,
  activeDotBottom: boolean,
  colorVariant?: string,
  displayStyle?: string
): string {
  const base = displayStyle ? `rds-avatar rds-avatar--${displayStyle} rds-avatar--${size}` : 'rds-avatar';
  return `${base}${activityRing ? ' rds-avatar--with-ring' : ''}${activeDotTop ? ' rds-avatar--dot-top' : ''}${activeDotBottom ? ' rds-avatar--dot-bottom' : ''}${colorVariant ? ` rds-avatar--${colorVariant}` : ''}`;
}

export function getInitials(title?: string, children?: React.ReactNode): React.ReactNode {
  if (typeof title === 'string' && title.trim()) {
    return title.trim().split(/\s+/).map((n) => n[0]).join('').toUpperCase();
  }
  return children;
}

export interface AvatarCoreProps {
  size: AvatarSize;
  sx?: AvatarProps['sx'];
  activityRing: boolean;
  activeDotTop: boolean;
  activeDotBottom: boolean;
  avatarProps: AvatarProps;
  children?: React.ReactNode;
  title?: string;
  useFullInitials?: boolean;
}

export function AvatarCore({
  size,
  sx,
  activityRing,
  activeDotTop,
  activeDotBottom,
  avatarProps,
  children,
  title,
  useFullInitials = true,
}: AvatarCoreProps) {
  const avatarContent = useFullInitials
    ? getInitials(title, children)
    : title
      ? title.charAt(0).toUpperCase()
      : children;
  // Set on the dot itself so it scales with `size` in every display style
  // (the single-avatar root has no `rds-avatar--{size}` class).
  const dotStyle = { '--dot-scale': dotScale[size] ?? 1 } as React.CSSProperties;

  return (
    <>
      {activityRing && <span className="rds-avatar__ring" aria-hidden="true" />}
      <MuiAvatar sx={{ ...sizeStyles[size], ...sx }} alt={title ?? ''} {...avatarProps}>
        {avatarContent}
      </MuiAvatar>
      {activeDotTop && (
        <span className="rds-avatar__dot rds-avatar__dot--top" style={dotStyle} aria-label="active status top" />
      )}
      {activeDotBottom && (
        <span className="rds-avatar__dot rds-avatar__dot--bottom" style={dotStyle} aria-label="active status bottom" />
      )}
    </>
  );
}

export interface StackingAvatarsProps extends RdsStylingProps {
  avatars: Array<{ src?: string; title?: string; subText?: string; size?: AvatarSize }>;
  size: AvatarSize;
  maxVisibleAvatars: number;
  showRemainingCount: boolean;
  rootRef?: React.Ref<HTMLDivElement>;
}

export function StackingAvatarsView({
  avatars,
  size,
  maxVisibleAvatars,
  showRemainingCount,
  rootRef,
  className,
  sx,
  style,
}: StackingAvatarsProps) {
  const visibleAvatars = avatars.slice(0, maxVisibleAvatars);
  const remainingCount = Math.max(0, avatars.length - maxVisibleAvatars);
  const overlapOffset = overlapOffsets[size] ?? -22;
  const avatarSize = sizeStyles[size].width;
  const itemCount = visibleAvatars.length + (remainingCount > 0 && showRemainingCount ? 1 : 0);
  const stackWidth = itemCount > 1
    ? `calc(${avatarSize} + ${itemCount - 1} * (${avatarSize} + ${overlapOffset} * var(--rds-border-width-thin)))`
    : avatarSize;

  return (
    <Box
      ref={rootRef}
      className={joinClassNames(`rds-avatar rds-avatar--${size} rds-avatar__stacking avatar-container`, className)}
      sx={sx}
      style={{
        display: 'flex',
        alignItems: 'center',
        position: 'relative',
        flexShrink: 0,
        minHeight: avatarSize,
        width: stackWidth,
        ...style,
      }}
    >
      {visibleAvatars.map((avatar, idx) => (
        <MuiAvatar
          key={`${avatar.src ?? avatar.title ?? 'avatar'}-${idx}`}
          src={avatar.src}
          alt={avatar.title ?? ''}
          sx={{
            ...sizeStyles[size],
            position: 'relative',
            zIndex: idx + 1,
            marginLeft: idx === 0 ? 0 : `${overlapOffset}px`,
            border: 'none',
            boxSizing: 'content-box',
            background: 'var(--rds-neutral-300)',
          }}
          className="rds-avatar__stacking-avatar"
        >
          {avatar.title ? avatar.title.charAt(0).toUpperCase() : null}
        </MuiAvatar>
      ))}
      {remainingCount > 0 && showRemainingCount && (
        <div
          className={`plus-indicator plus-indecator-${size}`}
          style={{
            marginLeft: `${overlapOffset}px`,
            zIndex: maxVisibleAvatars + 1,
            fontSize: overflowFontSize[size] ?? 'var(--rds-font-size-sm)',
          }}
        >
          +{remainingCount}
        </div>
      )}
    </Box>
  );
}

export interface NamedAvatarViewProps {
  displayStyle: 'with-name' | 'name-bottom';
  className: string;
  size: AvatarSize;
  sx?: AvatarProps['sx'];
  activityRing: boolean;
  activeDotTop: boolean;
  activeDotBottom: boolean;
  avatarProps: AvatarProps;
  title?: string;
  subText?: string;
  showName: boolean;
  showDesignation: boolean;
  children?: React.ReactNode;
}

export function NamedAvatarView({
  displayStyle,
  className,
  size,
  sx,
  activityRing,
  activeDotTop,
  activeDotBottom,
  avatarProps,
  title,
  subText,
  showName,
  showDesignation,
  children,
}: NamedAvatarViewProps) {
  const infoClass =
    displayStyle === 'name-bottom' ? 'rds-avatar__info rds-avatar__info--center' : 'rds-avatar__info';
  const wrapOuter = displayStyle === 'name-bottom';

  return (
    <div className={className}>
      {wrapOuter ? (
        <span className="rds-avatar__avatar-outer">
          <span className="rds-avatar__avatar-wrap">
            <AvatarCore
              size={size}
              sx={sx}
              activityRing={activityRing}
              activeDotTop={activeDotTop}
              activeDotBottom={activeDotBottom}
              avatarProps={avatarProps}
              title={title}
              children={children}
            />
          </span>
        </span>
      ) : (
        <span className="rds-avatar__avatar-wrap">
          <AvatarCore
            size={size}
            sx={sx}
            activityRing={activityRing}
            activeDotTop={activeDotTop}
            activeDotBottom={activeDotBottom}
            avatarProps={avatarProps}
            title={title}
            children={children}
          />
        </span>
      )}
      <div className={infoClass}>
        {showName && title && (
          <div className="rds-avatar__name" id={displayStyle === 'with-name' ? 'avatarname' : undefined}>
            {title}
          </div>
        )}
        {showDesignation && subText && <div className="rds-avatar__designation">{subText}</div>}
      </div>
    </div>
  );
}

export function SingleAvatarView({
  className,
  size,
  sx,
  activityRing,
  activeDotTop,
  activeDotBottom,
  avatarProps,
  title,
  children,
}: Omit<NamedAvatarViewProps, 'displayStyle' | 'subText' | 'showName' | 'showDesignation'>) {
  return (
    <span className={className}>
      <span className="rds-avatar__avatar-outer">
        <span className="rds-avatar__avatar-wrap">
          <AvatarCore
            size={size}
            sx={sx}
            activityRing={activityRing}
            activeDotTop={activeDotTop}
            activeDotBottom={activeDotBottom}
            avatarProps={avatarProps}
            title={title}
            children={children}
            useFullInitials={false}
          />
        </span>
      </span>
    </span>
  );
}
