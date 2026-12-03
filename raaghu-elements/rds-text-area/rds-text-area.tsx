import React, { useEffect, useId, useState } from "react";
import Box from "@mui/material/Box";
import { joinClassNames, type RdsStylingPropsWithoutStyle } from "../shared/utils/styling-props";
import { warnDeprecatedProp } from "../shared/utils/deprecation";
import "./rds-text-area.scss";

export enum TextareaState {
  Default = "Default",
  Active = "Active", 
  Selected = "Selected",
  Disabled = "Disabled",
  Error = "Error"
}

export enum TextareaStyle {
  Default = "Default",
  Pill = "Pill",
  BottomOutline = "Bottom Outline"
}

export interface RdsTextAreaProps extends RdsStylingPropsWithoutStyle {
  rows?: number;
  label?: string;
  placeholder?: string;
  value?: string;
  /** Disables the text area. */
  disabled?: boolean;
  /** Shows the text area in its selected style. */
  selected?: boolean;
  /** @deprecated Use `disabled` and `selected` instead. */
  state?: TextareaState;
  style?: TextareaStyle;
  showTitle?: boolean;
  isMandatory?: boolean;
  id?: string;
  dataTestId?: string;
  onChange?: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onClick?: (event: React.MouseEvent<HTMLTextAreaElement>) => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onFocus?: (event: React.FocusEvent<HTMLTextAreaElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLTextAreaElement>) => void;
  reset?: boolean;
  validationPattern?: RegExp;
  validationMsg?: string;
  isMultiUrl?: boolean;
  customClasses?: string;
}

const RdsTextArea = React.forwardRef<HTMLDivElement, RdsTextAreaProps>(function RdsTextArea(props, ref): React.JSX.Element {
  if (props.state !== undefined) warnDeprecatedProp('RdsTextArea', 'state', '`disabled` and `selected`');
  const baseState = props.disabled
    ? TextareaState.Disabled
    : props.selected
      ? TextareaState.Selected
      : props.state || TextareaState.Default;
  const [isValid, setIsValid] = useState(true);
  const [isMandatoryValid, setIsMandatoryValid] = useState(true);
  const [currentState, setCurrentState] = useState(baseState);
  // `useId` is stable across renders and matches between server and client (EL-RX-17).
  const reactId = useId();
  const assignedId = props.id || `rds-textarea-${reactId}`;
  // The required check only runs after the user has interacted (EL-RX-18).
  const [touched, setTouched] = useState(false);
  const errorId = `${assignedId}-error`;

  useEffect(() => {
    if (props.reset) {
      setIsValid(true);
      setIsMandatoryValid(true);
      setTouched(false);
    }
  }, [props.reset]);

  useEffect(() => {
    setCurrentState(baseState);
  }, [baseState]);

  const [prevValue, setPrevValue] = useState(props.value);
  if (props.value !== prevValue) {
    setPrevValue(props.value);
    if (props.isMandatory && touched && props.value !== undefined) {
      setIsMandatoryValid(props.value.trim().length > 0);
    }
  }

  useEffect(() => {
    if (!props.isMandatory) {
      setIsMandatoryValid(true);
    }
  }, [props.isMandatory]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const inputValue = e.target.value;
    setTouched(true);

    if (props.isMandatory) {
      setIsMandatoryValid(inputValue.trim().length > 0);
    }

    if (props.validationPattern) {
      const urlPattern = props.validationPattern;
      const urlValid = props.isMultiUrl
        ? inputValue.split("\n").every((url) => urlPattern.test(url))
        : urlPattern.test(inputValue);

      setIsValid(urlValid);
    }

    props.onChange?.(e);
  };

  const handleFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    if (currentState !== TextareaState.Disabled && currentState !== TextareaState.Error) {
      setCurrentState(TextareaState.Active);
    }
    props.onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    setTouched(true);
    if (props.isMandatory) {
      const inputValue = e.target.value;
      setIsMandatoryValid(inputValue.trim().length > 0);
    }

    if (currentState === TextareaState.Active) {
      setCurrentState(props.value ? TextareaState.Selected : TextareaState.Default);
    }
    props.onBlur?.(e);
  };

  const getStateClass = () => {
    switch (currentState) {
      case TextareaState.Active:
        return "textarea-active";
      case TextareaState.Selected:
        return "textarea-selected";
      case TextareaState.Error:
        return "textarea-error";
      case TextareaState.Disabled:
        return "textarea-disabled";
      default:
        return "textarea-default";
    }
  };

  const getStyleClass = () => {
    switch (props.style) {
      case TextareaStyle.Pill:
        return "textarea-pill";
      case TextareaStyle.BottomOutline:
        return "textarea-bottom-outline";
      default:
        return "textarea-style-default";
    }
  };

  const isDisabled = currentState === TextareaState.Disabled;
  const isError = currentState === TextareaState.Error || !isValid || (props.isMandatory && !isMandatoryValid);

  const getValidationMessage = () => {
    if (props.isMandatory && !isMandatoryValid) {
      return `${props.label || 'Label'} is required`;
    }
    return props.validationMsg;
  };

  return (
    <Box ref={ref} className={joinClassNames("rds-textarea-container", props.className)} sx={props.sx}>
      {props.showTitle !== false && props.label && (
        <label htmlFor={assignedId} className={`textarea-label ${isDisabled ? 'disabled' : ''}`}>
          {props.label}
          {props.isMandatory && <span className="required-asterisk"> *</span>}
        </label>
      )}
      
      <div className="textarea-wrapper">
        <textarea
          id={assignedId}
          className={`rds-textarea ${getStateClass()} ${getStyleClass()} ${props.customClasses || ""}`}
          disabled={isDisabled}
          rows={props.rows || 4}
          placeholder={props.placeholder}
          onClick={props.onClick}
          onKeyDown={props.onKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          data-testid={props.dataTestId}
          value={props.value}
          onChange={handleChange}
          aria-invalid={isError}
          aria-required={props.isMandatory ? true : undefined}
          aria-describedby={isError ? errorId : undefined}
        />
      </div>
      
      {isError && getValidationMessage() && (
        <div id={errorId} className="error-message">{getValidationMessage()}</div>
      )}
    </Box>
  );
});

RdsTextArea.displayName = 'RdsTextArea';
export default RdsTextArea;