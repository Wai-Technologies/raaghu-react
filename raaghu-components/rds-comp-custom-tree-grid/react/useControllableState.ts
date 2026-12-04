import { useCallback, useRef, useState } from 'react';

/**
 * Controlled-or-uncontrolled state. When `value` is provided the parent owns it;
 * otherwise internal state is used. `onChange` fires in both modes.
 */
export function useControllableState<V>(
  value: V | undefined,
  defaultValue: V | (() => V),
  onChange?: (next: V) => void
): [V, (next: V | ((prev: V) => V)) => void] {
  const [internal, setInternal] = useState<V>(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? (value as V) : internal;
  const currentRef = useRef(current);
  currentRef.current = current;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const set = useCallback(
    (next: V | ((prev: V) => V)) => {
      const resolved =
        typeof next === 'function' ? (next as (prev: V) => V)(currentRef.current) : next;
      if (Object.is(resolved, currentRef.current)) return;
      currentRef.current = resolved;
      if (!isControlled) setInternal(resolved);
      onChangeRef.current?.(resolved);
    },
    [isControlled]
  );

  return [current, set];
}
