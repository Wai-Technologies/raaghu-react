import { useState, useId, type ReactNode, type ComponentProps } from 'react';
import { Drawer as MuiDrawer, IconButton, type DrawerProps, type IconButtonProps } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import RdsButton from '../rds-button/rds-button';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-drawer.scss';

type DrawerCloseEvent = Parameters<NonNullable<DrawerProps['onClose']>>[0];
type DrawerCloseReason = Parameters<NonNullable<DrawerProps['onClose']>>[1];

type DrawerButtonProps = Partial<ComponentProps<typeof RdsButton>>;
type DrawerCloseButtonProps = Partial<IconButtonProps>;

export interface RdsDrawerProps extends Omit<DrawerProps, 'component' | 'slotProps' | 'title'> {
  children: ReactNode;
  /** Width for `left`/`right` anchors (defaults to 251). Applied as the height for `top`/`bottom` anchors. */
  width?: number | string;
  /** @deprecated Use `anchor` instead. */
  position?: 'left' | 'right' | 'top' | 'bottom';
  /**
   * Renders a trigger button next to the drawer. Without `open` the trigger toggles the drawer's
   * internal state. With `open` (controlled) the trigger reflects `open` (label, `aria-expanded`)
   * and does not change it; wire `triggerButtonProps.onClick` to update `open`.
   */
  showTrigger?: boolean;
  /** Text of the trigger button. @default 'Open Drawer' */
  triggerText?: string;
  /** Text of the trigger button while the drawer is open; falls back to `triggerText`. */
  triggerTextWhenOpen?: string;
  /** Initial open state when the drawer is uncontrolled. @default false */
  defaultOpen?: boolean;
  /** @deprecated Use `slotProps.trigger` instead. */
  triggerButtonProps?: DrawerButtonProps;
  /** Shows a close button inside the drawer. @default false */
  showCloseButton?: boolean;
  /** Accessible name of the header close icon; visible label is not shown. @default 'Close drawer' */
  closeButtonText?: string;
  /** @deprecated Use `slotProps.closeButton` instead. */
  closeButtonProps?: DrawerButtonProps;
  /** MUI Drawer slot props, plus `trigger` and `closeButton` for the built-in buttons. */
  slotProps?: DrawerProps['slotProps'] & { trigger?: DrawerButtonProps; closeButton?: DrawerCloseButtonProps };
  /** Centers the trigger button inside its wrapper. @default false */
  centerTrigger?: boolean;
  /** Class name of the trigger wrapper; defaults to 'rds-drawer-trigger-wrapper' when `centerTrigger` is set. */
  triggerWrapperClassName?: string;
  /**
   * Embeds the drawer in document flow (relative paper, full height) for flex layouts
   * such as app-shell — avoids SCSS `!important` fights with MUI fixed positioning.
   */
  embedded?: boolean;
  /** Visible drawer title; wired to the modal via `aria-labelledby` when set. */
  title?: ReactNode;
}

const RdsDrawer = ({
  children,
  width,
  position,
  anchor,
  sx,
  showTrigger = false,
  triggerText = 'Open Drawer',
  triggerTextWhenOpen,
  defaultOpen = false,
  triggerButtonProps,
  showCloseButton = false,
  closeButtonText = 'Close drawer',
  closeButtonProps,
  slotProps,
  centerTrigger = false,
  triggerWrapperClassName,
  embedded = false,
  variant = 'temporary',
  open,
  onClose,
  id,
  title,
  ModalProps: modalPropsFromConsumer,
  ...props
}: RdsDrawerProps) => {
  if (position !== undefined) warnDeprecatedProp('RdsDrawer', 'position', '`anchor`');

  if (triggerButtonProps !== undefined) warnDeprecatedProp('RdsDrawer', 'triggerButtonProps', '`slotProps.trigger`');
  if (closeButtonProps !== undefined) warnDeprecatedProp('RdsDrawer', 'closeButtonProps', '`slotProps.closeButton`');
  const { trigger: triggerSlot, closeButton: closeButtonSlot, ...drawerSlotProps } = slotProps ?? {};
  const drawerAnchor = anchor ?? position ?? 'left';
  const isControlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const actualOpen = isControlled ? open : internalOpen;
  const generatedId = useId();
  const titleId = useId();

  const handleToggle = () => {
    if (!isControlled) setInternalOpen((prev) => !prev);
  };

  const handleClose = (event: DrawerCloseEvent = {}, reason: DrawerCloseReason | 'buttonClick' = 'escapeKeyDown') => {
    if (!isControlled) setInternalOpen(false);
    onClose?.(event, reason as DrawerCloseReason);
  };

  const isSideAnchor = drawerAnchor === 'left' || drawerAnchor === 'right';
  const sizeSx = isSideAnchor ? { width: width ?? 251 } : width === undefined ? {} : { height: width };
  /** Temporary drawers use a full-viewport root; width on the root breaks right/left slide exit. */
  const rootLayoutSx = embedded || variant !== 'temporary' ? { ...sizeSx, flexShrink: 0 } : {};

  const drawerId = id ?? (showTrigger ? generatedId : undefined);

  const getButtonText = () => {
    if (triggerTextWhenOpen && actualOpen) {
      return triggerTextWhenOpen;
    }
    return triggerText;
  };

  const renderDrawerContent = () => {
    const headerClose = showCloseButton ? (
      <IconButton
        aria-label={closeButtonText}
        onClick={() => handleClose({}, 'buttonClick')}
        className="rds-drawer__close-button"
        size="small"
        {...closeButtonSlot}
      >
        <CloseIcon fontSize="small" />
      </IconButton>
    ) : null;

    if (title != null || showCloseButton) {
      return (
        <div className="rds-drawer__content">
          {(title != null || showCloseButton) && (
            <div className="rds-drawer__header">
              {title != null ? (
                <h2 id={titleId} className="rds-drawer__title">
                  {title}
                </h2>
              ) : (
                <span className="rds-drawer__title-spacer" />
              )}
              {headerClose}
            </div>
          )}
          {children}
        </div>
      );
    }
    return children;
  };

  const drawerContent = renderDrawerContent();

  const drawerElement = (
    <MuiDrawer
      {...props}
      slotProps={slotProps && drawerSlotProps}
      ModalProps={{
        ...modalPropsFromConsumer,
        ...(title != null ? { 'aria-labelledby': titleId } : {}),
      }}
      id={drawerId}
      anchor={drawerAnchor}
      variant={variant}
      open={actualOpen}
      onClose={handleClose}
      sx={[
        {
          ...rootLayoutSx,
          ...(embedded && { position: 'relative', height: '100%' }),
          '& .MuiDrawer-paper': {
            ...sizeSx,
            boxSizing: 'border-box',
            ...(embedded && {
              position: 'relative',
              top: 'auto',
              left: 'auto',
              height: '100%',
              marginTop: 0,
              marginLeft: 0,
              boxShadow: 'none',
            }),
          },
        },
        ...(sx === undefined ? [] : Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {drawerContent}
    </MuiDrawer>
  );

  if (showTrigger) {
    const triggerButton = (
      <RdsButton
        children={getButtonText()}
        onClick={handleToggle}
        aria-expanded={actualOpen}
        aria-controls={actualOpen ? drawerId : undefined}
        color="primary"
        layout="text-only"
        shape="rectangle"
        size="medium"
        variant="filled"
        textCase="unset"
        {...triggerButtonProps}
        {...triggerSlot}
      />
    );

    if (centerTrigger) {
      const wrapperClass = triggerWrapperClassName || 'rds-drawer-trigger-wrapper';
      return (
        <>
          <div className={wrapperClass}>
            {triggerButton}
          </div>
          {drawerElement}
        </>
      );
    }

    return (
      <>
        {triggerButton}
        {drawerElement}
      </>
    );
  }

  return drawerElement;
};
RdsDrawer.displayName = 'RdsDrawer';
export default RdsDrawer;
