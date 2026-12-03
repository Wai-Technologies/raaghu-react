import React from 'react';
import {
  BottomNavigation as MuiBottomNavigation,
  BottomNavigationAction as MuiBottomNavigationAction,
  BottomNavigationProps
} from '@mui/material';
import './rds-bottom-navigation.scss';

export interface RdsBottomNavigationItem {
  label: string;
  value: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface RdsBottomNavigationProps extends Omit<BottomNavigationProps, 'children'> {
  items: RdsBottomNavigationItem[];
  activeValue?: string;
  onItemChange?: (value: string) => void;
  showLabels?: boolean;  
}

const RdsBottomNavigation = React.forwardRef<HTMLDivElement, RdsBottomNavigationProps>(function RdsBottomNavigation({
  items,
  activeValue,
  onItemChange,
  showLabels = false, 
  value,
  onChange,
  ...props
}, ref) {
  const handleChange = (event: React.SyntheticEvent, newValue: string) => {
    if (onItemChange) {
      onItemChange(newValue);
    }
    if (onChange) {
      onChange(event, newValue);
    }
  };

  return (
    <div className="rds-bottom-navigation">
      <MuiBottomNavigation
        ref={ref}
        value={value || activeValue}
        onChange={handleChange}
        {...props}
      >
        {items.map((item) => (
          <MuiBottomNavigationAction
            key={item.value}
            label={showLabels ? item.label : undefined}  
            value={item.value}
            aria-label={showLabels ? undefined : item.label}
            icon={item.icon}
            disabled={item.disabled}
            showLabel={showLabels}
          />
        ))}
      </MuiBottomNavigation>
    </div>
  );
});

RdsBottomNavigation.displayName = 'RdsBottomNavigation';
export default RdsBottomNavigation;
