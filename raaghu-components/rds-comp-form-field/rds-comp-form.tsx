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
  form: UseFormReturn<TFieldValues, TContext, TTransformedValues>;
  onSubmit: SubmitHandler<TTransformedValues>;
  onInvalid?: SubmitErrorHandler<TFieldValues>;
  children?: ReactNode;
  noValidate?: boolean;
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
