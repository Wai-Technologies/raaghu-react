import {
  forwardRef,
  type ForwardedRef,
  type ForwardRefExoticComponent,
  type ForwardRefRenderFunction,
  type ReactElement,
  type RefAttributes,
} from 'react';

/**
 * `forwardRef` for props interfaces that keep a string index signature
 * (`[key: string]: unknown`) for backward compatibility.
 *
 * React's `forwardRef<T, P>` types the render function with `PropsWithoutRef<P>`,
 * which is `Omit<P, 'ref'>`. `Omit` on a type with a string index signature drops
 * every named prop, so all props would become `unknown`, both inside the component
 * and for consumers. This keeps the full props type on both sides.
 */
export function forwardRefWithIndexSignature<T, P>(
  render: (props: P, ref: ForwardedRef<T>) => ReactElement | null,
): ForwardRefExoticComponent<P & RefAttributes<T>> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return forwardRef(render as ForwardRefRenderFunction<T, any>) as unknown as ForwardRefExoticComponent<
    P & RefAttributes<T>
  >;
}
