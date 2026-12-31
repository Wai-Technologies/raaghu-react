import { useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react';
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
const DIGIT_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const formatter = (locale: string | undefined, options?: Intl.NumberFormatOptions) => {
  try {
    return new Intl.NumberFormat(locale, options);
  } catch {
    try {
      return new Intl.NumberFormat(locale);
    } catch {
      return new Intl.NumberFormat();
    }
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
  const places = decimals === undefined ? undefined : Math.min(20, Math.max(0, Math.floor(decimals)));
  const options = places === undefined ? formatOptions : { minimumFractionDigits: places, maximumFractionDigits: places, ...formatOptions };
  const text = `${prefix}${formatter(locale, options).format(value)}${suffix}`;
  const chars = [...text];
  const digitFormat = formatter(locale, { useGrouping: false });
  const digits = DIGIT_VALUES.map((digit) => digitFormat.format(digit));
  const valueRef = useRef<HTMLSpanElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const element = valueRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const check = () => setScrolls(element.scrollWidth - element.clientWidth > 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);

  return (
    <RdsBox {...rest} className={clsx(B, `${B}--${size}`, !animation && `${B}--static`, className)}>
      {label && (
        <RdsTypography component="span" className={`${B}__label`}>
          {label}
        </RdsTypography>
      )}
      <RdsTypography component="span" ref={valueRef} tabIndex={scrolls ? 0 : undefined} className={`${B}__value`}>
        <span className={`${B}__hidden`}>{text}</span>
        <span className={`${B}__digits`} aria-hidden="true">
          {chars.map((char, index) => {
            const key = chars.length - index;
            const digit = digits.indexOf(char);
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
                  {digits.map((d) => (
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

RdsCompAiNumberTicker.displayName = 'RdsCompAiNumberTicker';
export default RdsCompAiNumberTicker;
