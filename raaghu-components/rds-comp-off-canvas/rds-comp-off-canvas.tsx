import React, { type ReactNode, useId, useState } from "react";
import { Drawer, Box } from "@mui/material";
import Close from "@mui/icons-material/Close";
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
import RdsIconButton from "../../raaghu-elements/rds-icon-button/rds-icon-button";
import "./rds-comp-off-canvas.scss";
import type { RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";
export enum RdsOffcanvasPlacement {Start = "left",End = "right",Top = "top",Bottom = "bottom"}
export enum RdsOffcanvasBackDrop {Static = "static",True = "true",False = "false"}
export interface RdsCompOffcanvasProps extends RdsStylingProps {
  placement: RdsOffcanvasPlacement;
  backDrop: RdsOffcanvasBackDrop;
  scrolling?: boolean;
  preventEscapeKey?: boolean;
  offId: string;
  canvasTitle: string;
  offcanvaswidth?: number;
  onShow?: () => void;
  onClose?: () => void;
  children?: ReactNode;
  onclick?: (data: boolean) => void;
  className?: string;
  showPrimaryButton?: boolean;
  showSecondaryButton?: boolean;
  showTertiaryButton?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode | null;
  openButtonLabel?: string;
  cancelButtonLabel?: string;
  saveButtonLabel?: string;
  restoreButtonLabel?: string;
}
const RdsCompOffcanvas = React.forwardRef<HTMLDivElement, RdsCompOffcanvasProps>(function RdsCompOffcanvas({
  placement = RdsOffcanvasPlacement.End,
  backDrop = RdsOffcanvasBackDrop.True,
  scrolling = false,
  preventEscapeKey = true,
  offId,
  canvasTitle,
  offcanvaswidth,
  onShow,
  onClose,
  children,
  onclick,
  className,
  showPrimaryButton = false,
  showSecondaryButton = false,
  showTertiaryButton = false,
  open,
  onOpenChange,
  trigger,
  openButtonLabel = "Open Off Canvas",
  cancelButtonLabel = "CANCEL",
  saveButtonLabel = "SAVE",
  restoreButtonLabel = "RESTORE TO DEFAULT",
  sx,
  style,
}, ref) {
  const [internalOpen, setInternalOpen] = useState(false);
  const titleId = useId();
  const isStatic = backDrop === RdsOffcanvasBackDrop.Static;
  const isControlled = open !== undefined;
  const drawerOpen = isControlled ? open : internalOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const handleOpen = () => {
    if (onclick) onclick(true);
    setOpen(true);
    if (onShow) onShow();
  };
  const handleClose = () => {
    if (onClose) onClose();
    setOpen(false);
  };
  const getAnchor = () => {
    switch (placement) {
      case RdsOffcanvasPlacement.Start:
        return "left";
      case RdsOffcanvasPlacement.End:
        return "right";
      case RdsOffcanvasPlacement.Top:
        return "top";
      case RdsOffcanvasPlacement.Bottom:
        return "bottom";
      default:
        return "right";
    }
  };
  const isCanvasTitle = canvasTitle !== "" && canvasTitle !== undefined;
  return (
    <>
      <div className="offcanvas-text">
          {trigger === undefined ? (
            <div className="offcanvas_btn">
              <RdsButton text={openButtonLabel} style="filled" size="medium" onClick={handleOpen}/>
            </div>
          ) : trigger === null ? null : (
            <span className="offcanvas_trigger" onClick={handleOpen}>{trigger}</span>
          )}
        <Drawer
          anchor={getAnchor()}
          open={drawerOpen}
          onClose={(_, reason) => {
            if (isStatic && reason === "backdropClick") return;
            handleClose();
          }}
          disableEscapeKeyDown={isStatic || !preventEscapeKey}
          hideBackdrop={backDrop === RdsOffcanvasBackDrop.False}
          slotProps={{
            paper: {
              "aria-labelledby": isCanvasTitle ? titleId : undefined,
              ...(offcanvaswidth !== undefined && (getAnchor() === "left" || getAnchor() === "right")
                ? { sx: { width: offcanvaswidth, maxWidth: "100vw" } }
                : {}),
            },
          }}
          className={`offcanvas-drawer placement-${placement}`}
          id={offId}>
          <Box className={`offcanvas-container ${scrolling ? 'scrolling' : ''}`}>
            <Box className={`offcanvas-header ${isCanvasTitle ? '' : 'no-title'}`}>
              {isCanvasTitle ? (
                <div className="offcanvas-title-wrap">
                  <span id={titleId} className="offcanvas-title text-uppercase">{canvasTitle}</span>
                </div>
              ) : null}
              <div className="offcanvas-close-wrap">
                <RdsIconButton onClick={handleClose} tooltip={"Close"} className="offcanvas-close-button">
                  <Close />
                </RdsIconButton>
              </div>
            </Box>
            <Box
              // ref, className, sx and style all target the panel body (className already did before).
              ref={ref}
              className={`offcanvas-body ${className || ''} ${scrolling ? 'scrolling' : ''}`}
              sx={sx}
              style={style}
            >
              <div className="d-flex flex-column h-100">
                {children}
              </div>
              {(showPrimaryButton || showSecondaryButton || showTertiaryButton) && (
                <Box className="d-flex justify-content-start mt-auto offcanvas-margin offcanvas-footer">
                  <Box className="tertiary-button-container">
                    {showTertiaryButton && (
                      <RdsButton
                        text={restoreButtonLabel}
                        style="transparent"
                        size="medium"
                        layout="text-only"
                        className="offcanvas-action-btn offcanvas-tertiary-btn"
                        disableRipple
                        sx={{ minWidth: 0, width: 'auto' }}
                      />
                    )}
                  </Box>
                  <Box className="secondary-button-container">
                    {showSecondaryButton && (
                      <RdsButton text={cancelButtonLabel} style="outlined" size="medium" onClick={handleClose} className="offcanvas-cancel-btn" disableRipple sx={{ minWidth: 0, width: 'auto' }}/>
                    )}
                  </Box>
                  <Box className="primary-button-container">
                    {showPrimaryButton && (
                      <RdsButton text={saveButtonLabel} style="filled" size="medium" onClick={handleClose} className="offcanvas-action-btn" disableRipple sx={{ minWidth: 0, width: 'auto' }} />
                    )}
                  </Box>
                </Box>
              )}
            </Box>
          </Box>
        </Drawer>
      </div>
    </>
  );
});
RdsCompOffcanvas.displayName = "RdsCompOffcanvas";
export default RdsCompOffcanvas;