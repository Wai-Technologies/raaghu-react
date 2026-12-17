import type { FormHTMLAttributes, ReactNode, Ref } from 'react';
import clsx from 'clsx';
import {
  FormProvider,
  type FieldValues,
  type SubmitErrorHandler,
  type SubmitHandler,
  type UseFormReturn,
} from 'react-hook-form';
import './rds-comp-form-field.scss';

export interface RdsCompFormProps<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
> extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'onInvalid' | 'children'> {
  /** Form state returned by `useForm` from `react-hook-form`. Shared with every `RdsCompFormField` inside. */
  form: UseFormReturn<TFieldValues, TContext, TTransformedValues>;
  /** Called with the validated values when the form is submitted and every field is valid. */
  onSubmit: SubmitHandler<TTransformedValues>;
  /** Called with the field errors when the form is submitted and a field is invalid. */
  onInvalid?: SubmitErrorHandler<TFieldValues>;
  /** Form content: `RdsCompFormField` elements and the submit button. */
  children?: ReactNode;
  /** Turns off native browser validation so only the schema messages are shown. @default true */
  noValidate?: boolean;
  /** Ref to the `<form>` element. */
  ref?: Ref<HTMLFormElement>;
}

const RdsCompForm = <
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
>({
  form,
  onSubmit,
  onInvalid,
  children,
  className,
  noValidate = true,
  ref,
  ...props
}: RdsCompFormProps<TFieldValues, TContext, TTransformedValues>) => (
  <FormProvider {...form}>
    <form
      ref={ref}
      noValidate={noValidate}
      {...props}
      className={clsx('rds-comp-form', className)}
      onSubmit={form.handleSubmit(onSubmit, onInvalid)}
    >
      {children}
    </form>
  </FormProvider>
);
RdsCompForm.displayName = 'RdsCompForm';
export default RdsCompForm;
