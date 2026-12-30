import { type SyntheticEvent, type ReactNode } from 'react';
import {
  BottomNavigation as MuiBottomNavigation,
  BottomNavigationAction as MuiBottomNavigationAction,
  type BottomNavigationProps
} from '@mui/material';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-bottom-navigation.scss';

const EMPTY_ARRAY: never[] = [];

export interface RdsBottomNavigationItem {
  label: string;
  value: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface RdsBottomNavigationProps extends Omit<BottomNavigationProps, 'children' | 'component'> {
  /** Navigation items (label, value, icon, disabled) to render. */
  items: RdsBottomNavigationItem[];
  /** @deprecated Use `value` instead. */
  activeValue?: string;
  /** @deprecated Use `onChange` instead. */
  onItemChange?: (value: string) => void;
  /** Shows the label of every item. When `false`, item labels are hidden. Defaults to `false`. */
  showLabels?: boolean;
  /** Accessible name for the navigation landmark. @default 'Bottom navigation' */
  navigationLabel?: string;
}

const RdsBottomNavigation = ({
  items = EMPTY_ARRAY,
  activeValue,
  onItemChange,
  showLabels = false,
  navigationLabel = 'Bottom navigation',
  value,
  onChange,
  'data-testid': dataTestId,
  ...props
}: RdsBottomNavigationProps & { 'data-testid'?: string }) => {
  if (activeValue !== undefined) warnDeprecatedProp('RdsBottomNavigation', 'activeValue', '`value`');
  if (onItemChange !== undefined) warnDeprecatedProp('RdsBottomNavigation', 'onItemChange', '`onChange`');

  const handleChange = (event: SyntheticEvent, newValue: string) => {
    onItemChange?.(newValue);
    onChange?.(event, newValue);
  };

  const selectedValue = value ?? activeValue;

  return (
    <nav className="rds-bottom-navigation" aria-label={navigationLabel} data-testid={dataTestId}>
      <MuiBottomNavigation
        {...props}
        value={selectedValue}
        onChange={handleChange}
        showLabels={showLabels}
      >
        {items.map((item, index) => (
          <MuiBottomNavigationAction
            key={`${item.value}-${index}`}
            label={showLabels ? item.label : undefined}
            value={item.value}
            icon={item.icon}
            disabled={item.disabled}
            showLabel={showLabels}
            aria-label={item.label}
            aria-current={item.value === selectedValue ? 'page' : undefined}
          />
        ))}
      </MuiBottomNavigation>
    </nav>
  );
};

RdsBottomNavigation.displayName = 'RdsBottomNavigation';
export default RdsBottomNavigation;
