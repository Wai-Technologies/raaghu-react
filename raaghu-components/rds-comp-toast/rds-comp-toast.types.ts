import type { ReactNode, SyntheticEvent } from "react";
import type { RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";

export enum ToastLayout {
  Text = "text",
  Download = "download",
  Chat = "chat",
  Request = "request",
}

export enum ToastState {
  Basic = "basic",
  Info = "info",
  Success = "success",
  Warning = "warning",
  Error = "error",
}

export enum ToastLeadingIcon {
  Circle = "circle",
  Plus = "plus",
}

export enum ToastPosition {
  TopLeft = "topLeft",
  TopCenter = "topCenter",
  TopRight = "topRight",
  MiddleLeft = "middleLeft",
  MiddleCenter = "middleCenter",
  MiddleRight = "middleRight",
  BottomLeft = "bottomLeft",
  BottomCenter = "bottomCenter",
  BottomRight = "bottomRight",
}

export type ToastDefaultAction =
  | "cancel"
  | "goToDownloads"
  | "reply"
  | "markAsRead"
  | "reject"
  | "accept";

export interface RdsCompToastProps extends RdsStylingProps {
  headerText?: string;
  subText: string;
  delay?: number;
  autohide?: boolean;
  chrome?: {
    header?: "visible" | "hidden";
    leading?: "visible" | "hidden";
    dismiss?: "visible" | "hidden";
    subText?: "visible" | "hidden";
  };
  layout: ToastLayout;
  /** Semantic colour of the toast (basic, info, success, warning, error). */
  color?: ToastState;
  /** @deprecated Use `color` instead. */
  state?: ToastState;
  /** @deprecated Use `color` instead. */
  severity?: ToastState;
  placeholder?: string;
  progressWidth?: number;
  filename?: string;
  position?: ToastPosition;
  leadingIcon: ToastLeadingIcon;
  chatTime?: string;
  pauseOnHover?: boolean;
  action?: ReactNode;
  /**
   * Called when one of the built-in footer buttons is clicked
   * (download: `cancel` / `goToDownloads`; chat: `reply` / `markAsRead`; request: `reject` / `accept`).
   * Ignored when a custom `action` is supplied.
   */
  onAction?: (action: ToastDefaultAction, event: SyntheticEvent) => void;
  /** Chat layout: called with the reply input's current value when the built-in Reply button is clicked. */
  onReply?: (value: string, event: SyntheticEvent) => void;
  open?: boolean;
  onClose?: (event: SyntheticEvent | null, reason: 'closeClick' | 'timeout') => void;
  /** @deprecated Use `chrome.header`. */
  showHeader?: boolean;
  /** @deprecated Use `chrome.leading`. */
  showLeading?: boolean;
  /** @deprecated Use `chrome.dismiss`. */
  showDismiss?: boolean;
  /** @deprecated Use `chrome.subText`. */
  showSubText?: boolean;
  [key: string]: unknown;
}
