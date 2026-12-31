import { type HTMLAttributes, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-number-ticker.scss';

export interface RdsCompAiNumberTickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  value: number;
  label?: string;
  locale?: string;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  formatOptions?: Intl.NumberFormatOptions;
  size?: 'small' | 'medium' | 'large';
  animation?: boolean;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const B = 'rds-comp-ai-number-ticker';
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

const formatNumber = (value: number, locale: string | undefined, options: Intl.NumberFormatOptions) => {
  try {
    return new Intl.NumberFormat(locale, options).format(value);
  } catch {
    return new Intl.NumberFormat(undefined, options).format(value);
  }
};

const RdsCompAiNumberTicker = ({
  value,
  label,
  locale,
  decimals,
  prefix = '',
  suffix = '',
  formatOptions,
  size = 'medium',
  animation = true,
  className,
  ...rest
}: RdsCompAiNumberTickerProps) => {
  const options = decimals === undefined ? { ...formatOptions } : { minimumFractionDigits: decimals, maximumFractionDigits: decimals, ...formatOptions };
  const text = `${prefix}${formatNumber(value, locale, options)}${suffix}`;
  const chars = [...text];

  return (
    <RdsBox {...rest} className={clsx(B, `${B}--${size}`, !animation && `${B}--static`, className)}>
      {label && (
        <RdsTypography component="span" className={`${B}__label`}>
          {label}
        </RdsTypography>
      )}
      <RdsTypography component="span" className={`${B}__value`}>
        <span className={`${B}__hidden`}>{text}</span>
        <span className={`${B}__digits`} aria-hidden="true">
          {chars.map((char, index) => {
            const key = chars.length - index;
            const digit = DIGITS.indexOf(char);
            if (digit < 0) {
              return (
                <span key={key} className={`${B}__symbol`}>
                  {char}
                </span>
              );
            }
            return (
              <span key={key} className={`${B}__column`}>
                <span className={`${B}__strip`} style={{ transform: `translateY(${digit * -10}%)` }}>
                  {DIGITS.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </span>
              </span>
            );
          })}
        </span>
      </RdsTypography>
    </RdsBox>
  );
};

export default RdsCompAiNumberTicker;
