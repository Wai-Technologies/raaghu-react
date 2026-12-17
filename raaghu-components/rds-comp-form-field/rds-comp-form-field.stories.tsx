import { useState } from 'react';
import type { Meta, StoryContext, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { useEffect, useGlobals, useRef } from 'storybook/preview-api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import RdsCompForm from './rds-comp-form';
import RdsCompFormField, { type RdsCompFormFieldProps } from './rds-comp-form-field';
import RdsInput from '../../raaghu-elements/rds-input/rds-input';
import RdsTextArea from '../../raaghu-elements/rds-text-area/rds-text-area';
import RdsSelect from '../../raaghu-elements/rds-select/rds-select';
import RdsAutocomplete from '../../raaghu-elements/rds-autocomplete/rds-autocomplete';
import RdsCheckbox from '../../raaghu-elements/rds-checkbox/rds-checkbox';
import RdsSwitch from '../../raaghu-elements/rds-switch/rds-switch';
import RdsRadio from '../../raaghu-elements/rds-radio/rds-radio';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';

type FieldArgs = Partial<
  Pick<
    RdsCompFormFieldProps,
    'label' | 'helperText' | 'required' | 'disabled' | 'readOnly' | 'size' | 'orientation' | 'className'
  >
>;

const shared = ({ disabled, readOnly, size }: FieldArgs): FieldArgs => ({ disabled, readOnly, size });

const firstField = (args: FieldArgs): FieldArgs => ({
  label: args.label,
  helperText: args.helperText,
  required: args.required,
  className: args.className,
  ...shared(args),
});

const countries = [
  { label: 'India', value: 'in' },
  { label: 'Germany', value: 'de' },
  { label: 'United States', value: 'us' },
];

const cities = [{ label: 'Pune' }, { label: 'Berlin' }, { label: 'New York' }];

const interestOptions = ['Design', 'Engineering', 'Product', 'Research'];

const Submitted = ({ values }: { values: unknown }) =>
  values ? (
    <RdsTypography variant="body2" component="pre" role="status">
      {JSON.stringify(values, null, 2)}
    </RdsTypography>
  ) : null;

const attribute = (key: string, value: unknown) => {
  if (value === undefined || value === null || value === '' || value === false) return '';
  if (value === true) return key;
  return `${key}="${String(value).replace(/"/g, '&quot;')}"`;
};

const fieldAttributes = (name: string, args: FieldArgs, extra: string[] = []) =>
  [
    `name="${name}"`,
    attribute('label', args.label),
    attribute('helperText', args.helperText),
    attribute('required', args.required),
    attribute('disabled', args.disabled),
    attribute('readOnly', args.readOnly),
    attribute('size', args.size),
    attribute('orientation', args.orientation),
    attribute('className', args.className),
    ...extra,
  ].filter(Boolean);

const fieldCode = (name: string, args: FieldArgs, child: string, indent = '      ') =>
  [
    `${indent}<RdsCompFormField`,
    ...fieldAttributes(name, args).map((item) => `${indent}  ${item}`),
    `${indent}>`,
    `${indent}  ${child}`,
    `${indent}</RdsCompFormField>`,
  ].join('\n');

const sourceFrom =
  (build: (args: FieldArgs) => string) =>
  (_code: string, context: StoryContext) =>
    build(context.args as FieldArgs);

const formSource = ({
  imports,
  schema,
  valuesType,
  formName,
  useFormOptions,
  fields,
}: {
  imports: string[];
  schema: string;
  valuesType: string;
  formName: string;
  useFormOptions: string;
  fields: string;
}) =>
  [
    "import { useForm } from 'react-hook-form';",
    "import { zodResolver } from '@hookform/resolvers/zod';",
    "import { z } from 'zod';",
    "import { RdsCompForm, RdsCompFormField } from '@waiin/raaghu-react/form';",
    `import { ${imports.join(', ')} } from '@waiin/raaghu-react';`,
    '',
    schema,
    '',
    `type ${valuesType} = z.infer<typeof schema>;`,
    '',
    `export const ${formName} = ({ onSubmit }: { onSubmit: (values: ${valuesType}) => void }) => {`,
    `  const form = useForm<${valuesType}>({`,
    '    resolver: zodResolver(schema),',
    useFormOptions,
    '  });',
    '',
    '  return (',
    '    <RdsCompForm form={form} onSubmit={onSubmit}>',
    fields,
    '    </RdsCompForm>',
    '  );',
    '};',
  ].join('\n');

const meta = {
  title: 'Components/Form Field',
  component: RdsCompFormField,
  subcomponents: { RdsCompForm },
  tags: ['autodocs', 'stable'],
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
    docs: {
      description: {
        component:
          '`RdsCompForm` connects a `react-hook-form` form to its fields, and `RdsCompFormField` connects one field to an existing Raaghu input. The field injects `value`, `onChange`, `onBlur`, `name`, `error`, `id` and the ARIA attributes into its child, shows the label and required marker, and replaces the helper text with the validation message once the field is touched or the form is submitted. The message has `role="alert"`, the input gets `aria-invalid` and `aria-describedby`, and focus moves to the first invalid field on submit. Server errors set with `form.setError` are shown the same way. Import both from `@waiin/raaghu-react/form`, which needs `react-hook-form`, plus `zod` and `@hookform/resolvers` when validating with a schema.\n\nIn these stories `required`, `disabled`, `readOnly` and `size` apply to every field of the form, `orientation` to the radio group or checkbox group, and `label` and `helperText` to the first field, because each field has its own label.\n\nThe table lists the props you can try here. `RdsCompFormField` also takes `name` (the field path in the form values, required), `children` (the input element), `render` (renders the input yourself, for example a group of checkboxes), `group` (renders a `fieldset` with the label as its `legend`), `control` (a form control when the field is outside `RdsCompForm`), `rules` (react-hook-form validation rules when there is no schema), `className` and `sx`.',
      },
    },
  },
  argTypes: {
    name: { table: { disable: true }, control: false },
    children: { table: { disable: true }, control: false },
    render: { table: { disable: true }, control: false },
    control: { table: { disable: true }, control: false },
    rules: { table: { disable: true }, control: false },
    sx: { table: { disable: true }, control: false },
    group: { table: { disable: true }, control: false },
    className: { table: { disable: true }, control: false },
    label: { control: 'text' },
    helperText: { control: 'text' },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    orientation: { control: 'select', options: ['vertical', 'horizontal'] },
  },
  args: {
    name: 'name',
    label: 'Full name',
    helperText: 'As shown on your ID',
    required: true,
    disabled: false,
    readOnly: false,
    orientation: 'vertical',
  },
} satisfies Meta<typeof RdsCompFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

const hideOrientation = { orientation: { table: { disable: true } } };

const defaultSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  phone: z.string().regex(/^(\+\d{12}|\d{10})$/, 'Enter a 10-digit phone number'),
  contact: z.enum(['email', 'phone']),
});

const contactOptions = [
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
];

type DefaultValues = z.infer<typeof defaultSchema>;

const DefaultForm = (args: FieldArgs) => {
  const [values, setValues] = useState<DefaultValues>();
  const form = useForm<DefaultValues>({
    resolver: zodResolver(defaultSchema),
    defaultValues: { name: '', email: '', phone: '', contact: 'email' },
    mode: 'onTouched',
  });
  return (
    <RdsCompForm form={form} onSubmit={setValues} aria-label="Default">
      <RdsCompFormField
        name="name"
        {...firstField(args)}
      >
        <RdsInput placeholder="Asha Patel" />
      </RdsCompFormField>
      <RdsCompFormField
        name="email"
        label="Email"
        helperText="We never share your email"
        required={args.required}
        {...shared(args)}
      >
        <RdsInput placeholder="name@example.com" />
      </RdsCompFormField>
      <RdsCompFormField
        name="phone"
        label="Phone number"
        helperText="10 digits, or + and 12 digits"
        required={args.required}
        {...shared(args)}
      >
        <RdsInput layout="phone number" />
      </RdsCompFormField>
      <RdsCompFormField
        name="contact"
        label="Preferred contact"
        required={args.required}
        orientation={args.orientation}
        {...shared(args)}
      >
        <RdsRadio options={contactOptions} />
      </RdsCompFormField>
      <div>
        <RdsButton type="submit" variant="filled" color="primary">Submit</RdsButton>
      </div>
      <Submitted values={values} />
    </RdsCompForm>
  );
};

const defaultSource = (args: FieldArgs) =>
  formSource({
    imports: ['RdsButton', 'RdsInput', 'RdsRadio'],
    schema: [
      'const contactOptions = [',
      "  { value: 'email', label: 'Email' },",
      "  { value: 'phone', label: 'Phone' },",
      '];',
      '',
      'const schema = z.object({',
      "  name: z.string().trim().min(1, 'Full name is required'),",
      "  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),",
      "  phone: z.string().regex(/^(\\+\\d{12}|\\d{10})$/, 'Enter a 10-digit phone number'),",
      "  contact: z.enum(['email', 'phone']),",
      '});',
    ].join('\n'),
    valuesType: 'ContactValues',
    formName: 'ContactForm',
    useFormOptions: "    defaultValues: { name: '', email: '', phone: '', contact: 'email' },\n    mode: 'onTouched',",
    fields: [
      fieldCode('name', firstField(args), '<RdsInput placeholder="Asha Patel" />'),
      fieldCode(
        'email',
        { label: 'Email', helperText: 'We never share your email', required: args.required, ...shared(args) },
        '<RdsInput placeholder="name@example.com" />',
      ),
      fieldCode(
        'phone',
        { label: 'Phone number', helperText: '10 digits, or + and 12 digits', required: args.required, ...shared(args) },
        '<RdsInput layout="phone number" />',
      ),
      fieldCode(
        'contact',
        { label: 'Preferred contact', required: args.required, orientation: args.orientation, ...shared(args) },
        '<RdsRadio options={contactOptions} />',
      ),
      '      <RdsButton type="submit" variant="filled" color="primary">Submit</RdsButton>',
    ].join('\n'),
  });

export const Default: Story = {
  render: (args) => <DefaultForm {...args} />,
  parameters: { docs: { source: { transform: sourceFrom(defaultSource) } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
    await expect(await canvas.findByText('Full name is required')).toHaveAttribute('role', 'alert');
    await expect(canvas.getByText('Email is required')).toHaveAttribute('role', 'alert');
    await expect(canvas.getByText('Enter a 10-digit phone number')).toHaveAttribute('role', 'alert');
  },
};

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  bio: z.string().trim().min(10, 'Write at least 10 characters'),
});

type ProfileValues = z.infer<typeof profileSchema>;

const TextWithZodForm = (args: FieldArgs) => {
  const [values, setValues] = useState<ProfileValues>();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', email: '', bio: '' },
    mode: 'onTouched',
  });
  return (
    <RdsCompForm form={form} onSubmit={setValues} aria-label="Profile">
      <RdsCompFormField
        name="name"
        {...firstField(args)}
      >
        <RdsInput placeholder="Asha Patel" />
      </RdsCompFormField>
      <RdsCompFormField name="email" helperText="We never share your email" required={args.required} {...shared(args)}>
        <RdsInput label="Email" placeholder="name@example.com" />
      </RdsCompFormField>
      <RdsCompFormField name="bio" label="Short bio" helperText="At least 10 characters" {...shared(args)}>
        <RdsTextArea rows={3} />
      </RdsCompFormField>
      <div>
        <RdsButton type="submit" variant="filled" color="primary">Save profile</RdsButton>
      </div>
      <Submitted values={values} />
    </RdsCompForm>
  );
};

const textWithZodSource = (args: FieldArgs) =>
  formSource({
    imports: ['RdsButton', 'RdsInput', 'RdsTextArea'],
    schema: [
      'const schema = z.object({',
      "  name: z.string().trim().min(1, 'Full name is required'),",
      "  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),",
      "  bio: z.string().trim().min(10, 'Write at least 10 characters'),",
      '});',
    ].join('\n'),
    valuesType: 'ProfileValues',
    formName: 'ProfileForm',
    useFormOptions: "    defaultValues: { name: '', email: '', bio: '' },\n    mode: 'onTouched',",
    fields: [
      fieldCode('name', firstField(args), '<RdsInput placeholder="Asha Patel" />'),
      fieldCode(
        'email',
        { helperText: 'We never share your email', required: args.required, ...shared(args) },
        '<RdsInput label="Email" placeholder="name@example.com" />',
      ),
      fieldCode('bio', { label: 'Short bio', helperText: 'At least 10 characters', ...shared(args) }, '<RdsTextArea rows={3} />'),
      '      <RdsButton type="submit" variant="filled" color="primary">Save profile</RdsButton>',
    ].join('\n'),
  });

export const TextWithZod: Story = {
  name: 'Text with zod',
  argTypes: hideOrientation,
  render: (args) => <TextWithZodForm {...args} />,
  parameters: { docs: { source: { transform: sourceFrom(textWithZodSource) } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save profile' }));
    const message = await canvas.findByText('Full name is required');
    await expect(message).toHaveAttribute('role', 'alert');
    await waitFor(() => expect(canvas.getByRole('textbox', { name: /Full name/ })).toHaveFocus());
  },
};

const locationSchema = z.object({
  country: z.string().min(1, 'Choose a country'),
  city: z.object({ label: z.string() }, { invalid_type_error: 'Choose a city' }),
  plan: z.string().min(1, 'Choose a plan'),
});

type LocationValues = z.infer<typeof locationSchema>;

const planOptions = [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
  { value: 'team', label: 'Team' },
];

const SelectForm = (args: FieldArgs) => {
  const [values, setValues] = useState<LocationValues>();
  const form = useForm<LocationValues>({
    resolver: zodResolver(locationSchema),
    defaultValues: { country: '', city: null as unknown as LocationValues['city'], plan: '' },
    mode: 'onTouched',
  });
  return (
    <RdsCompForm form={form} onSubmit={setValues} aria-label="Location">
      <RdsCompFormField
        name="country"
        {...firstField(args)}
      >
        <RdsSelect options={countries} placeholder="Select a country" />
      </RdsCompFormField>
      <RdsCompFormField name="city" label="City" required={args.required} {...shared(args)}>
        <RdsAutocomplete options={cities} placeholder="Search a city" />
      </RdsCompFormField>
      <RdsCompFormField
        name="plan"
        label="Plan"
        required={args.required}
        orientation={args.orientation}
        {...shared(args)}
      >
        <RdsRadio options={planOptions} />
      </RdsCompFormField>
      <div>
        <RdsButton type="submit" variant="filled" color="primary">Continue</RdsButton>
      </div>
      <Submitted values={values} />
    </RdsCompForm>
  );
};

const selectSource = (args: FieldArgs) =>
  formSource({
    imports: ['RdsAutocomplete', 'RdsButton', 'RdsRadio', 'RdsSelect'],
    schema: [
      'const countries = [',
      "  { label: 'India', value: 'in' },",
      "  { label: 'Germany', value: 'de' },",
      "  { label: 'United States', value: 'us' },",
      '];',
      '',
      "const cities = [{ label: 'Pune' }, { label: 'Berlin' }, { label: 'New York' }];",
      '',
      'const planOptions = [',
      "  { value: 'free', label: 'Free' },",
      "  { value: 'pro', label: 'Pro' },",
      "  { value: 'team', label: 'Team' },",
      '];',
      '',
      'const schema = z.object({',
      "  country: z.string().min(1, 'Choose a country'),",
      "  city: z.object({ label: z.string() }, { invalid_type_error: 'Choose a city' }),",
      "  plan: z.string().min(1, 'Choose a plan'),",
      '});',
    ].join('\n'),
    valuesType: 'LocationValues',
    formName: 'LocationForm',
    useFormOptions: "    defaultValues: { country: '', city: null, plan: '' },\n    mode: 'onTouched',",
    fields: [
      fieldCode('country', firstField(args), '<RdsSelect options={countries} placeholder="Select a country" />'),
      fieldCode(
        'city',
        { label: 'City', required: args.required, ...shared(args) },
        '<RdsAutocomplete options={cities} placeholder="Search a city" />',
      ),
      fieldCode(
        'plan',
        { label: 'Plan', required: args.required, orientation: args.orientation, ...shared(args) },
        '<RdsRadio options={planOptions} />',
      ),
      '      <RdsButton type="submit" variant="filled" color="primary">Continue</RdsButton>',
    ].join('\n'),
  });

export const Select: Story = {
  args: {
    label: 'Country',
    helperText: 'Where you live',
    required: true,
    disabled: false,
    orientation: 'horizontal',
  },
  render: (args) => <SelectForm {...args} />,
  parameters: { docs: { source: { transform: sourceFrom(selectSource) } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(await canvas.findByText('Choose a country')).toHaveAttribute('role', 'alert');
  },
};

const preferencesSchema = z.object({
  interests: z.array(z.string()).min(1, 'Pick at least one interest'),
  newsletter: z.boolean(),
  terms: z.boolean().refine((accepted) => accepted, 'Accept the terms to continue'),
});

type PreferencesValues = z.infer<typeof preferencesSchema>;

const CheckboxGroupForm = (args: FieldArgs) => {
  const [values, setValues] = useState<PreferencesValues>();
  const form = useForm<PreferencesValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: { interests: [], newsletter: false, terms: false },
  });
  return (
    <RdsCompForm form={form} onSubmit={setValues} aria-label="Preferences">
      <RdsCompFormField
        name="interests"
        {...firstField(args)}
        orientation={args.orientation}
        group
        render={({ field, ariaProps, size }) => (
          <>
            {interestOptions.map((option) => (
              <RdsCheckbox
                key={option}
                label={option}
                name={field.name}
                size={size === 'large' ? 'medium' : size}
                checked={field.value.includes(option)}
                disabled={field.disabled}
                onBlur={field.onBlur}
                onChange={(_, checked) =>
                  field.onChange(
                    checked ? [...field.value, option] : field.value.filter((item: string) => item !== option),
                  )
                }
                slotProps={{ input: { ...ariaProps } }}
              />
            ))}
          </>
        )}
      />
      <RdsCompFormField name="newsletter" {...shared(args)}>
        <RdsSwitch label="Send me the monthly newsletter" />
      </RdsCompFormField>
      <RdsCompFormField name="terms" required={args.required} {...shared(args)}>
        <RdsCheckbox label="I accept the terms and conditions" />
      </RdsCompFormField>
      <div>
        <RdsButton type="submit" variant="filled" color="primary">Save preferences</RdsButton>
      </div>
      <Submitted values={values} />
    </RdsCompForm>
  );
};

const checkboxGroupSource = (args: FieldArgs) =>
  formSource({
    imports: ['RdsButton', 'RdsCheckbox', 'RdsSwitch'],
    schema: [
      "const interestOptions = ['Design', 'Engineering', 'Product', 'Research'];",
      '',
      'const schema = z.object({',
      "  interests: z.array(z.string()).min(1, 'Pick at least one interest'),",
      '  newsletter: z.boolean(),',
      "  terms: z.boolean().refine((accepted) => accepted, 'Accept the terms to continue'),",
      '});',
    ].join('\n'),
    valuesType: 'PreferencesValues',
    formName: 'PreferencesForm',
    useFormOptions: '    defaultValues: { interests: [], newsletter: false, terms: false },',
    fields: [
      '      <RdsCompFormField',
      ...fieldAttributes('interests', { ...firstField(args), orientation: args.orientation }, ['group']).map(
        (item) => `        ${item}`,
      ),
      '        render={({ field, ariaProps, size }) => (',
      '          <>',
      '            {interestOptions.map((option) => (',
      '              <RdsCheckbox',
      '                key={option}',
      '                label={option}',
      '                name={field.name}',
      "                size={size === 'large' ? 'medium' : size}",
      '                checked={field.value.includes(option)}',
      '                disabled={field.disabled}',
      '                onBlur={field.onBlur}',
      '                onChange={(_, checked) =>',
      '                  field.onChange(checked ? [...field.value, option] : field.value.filter((item) => item !== option))',
      '                }',
      '                slotProps={{ input: { ...ariaProps } }}',
      '              />',
      '            ))}',
      '          </>',
      '        )}',
      '      />',
      fieldCode('newsletter', shared(args), '<RdsSwitch label="Send me the monthly newsletter" />'),
      fieldCode(
        'terms',
        { required: args.required, ...shared(args) },
        '<RdsCheckbox label="I accept the terms and conditions" />',
      ),
      '      <RdsButton type="submit" variant="filled" color="primary">Save preferences</RdsButton>',
    ].join('\n'),
  });

export const CheckboxGroup: Story = {
  name: 'Checkbox group',
  argTypes: { readOnly: { table: { disable: true } } },
  args: {
    label: 'Interests',
    helperText: 'Pick one or more',
    required: true,
    disabled: false,
  },
  render: (args) => <CheckboxGroupForm {...args} />,
  parameters: { docs: { source: { transform: sourceFrom(checkboxGroupSource) } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save preferences' }));
    await expect(await canvas.findByText('Pick at least one interest')).toHaveAttribute('role', 'alert');
    await waitFor(() => expect(canvas.getByRole('checkbox', { name: 'Design' })).toHaveFocus());
  },
};

const signUpSchema = z.object({
  username: z.string().trim().min(3, 'Use at least 3 characters'),
  email: z.string().trim().email('Enter a valid email address'),
});

type SignUpValues = z.infer<typeof signUpSchema>;

const takenEmails = ['taken@example.com'];

const ServerErrorForm = (args: FieldArgs) => {
  const [values, setValues] = useState<SignUpValues>();
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { username: 'asha', email: 'taken@example.com' },
  });
  const onSubmit = async (data: SignUpValues) => {
    setValues(undefined);
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (takenEmails.includes(data.email)) {
      form.setError('email', { type: 'server', message: 'This email is already registered' }, { shouldFocus: true });
      return;
    }
    setValues(data);
  };
  return (
    <RdsCompForm form={form} onSubmit={onSubmit} aria-label="Sign up">
      <RdsCompFormField name="username" label="Username" required={args.required} {...shared(args)}>
        <RdsInput />
      </RdsCompFormField>
      <RdsCompFormField
        name="email"
        {...firstField(args)}
      >
        <RdsInput />
      </RdsCompFormField>
      <div>
        <RdsButton type="submit" variant="filled" color="primary" loading={form.formState.isSubmitting}>
          Create account
        </RdsButton>
      </div>
      <Submitted values={values} />
    </RdsCompForm>
  );
};

const serverErrorSource = (args: FieldArgs) =>
  [
    "import { useForm } from 'react-hook-form';",
    "import { zodResolver } from '@hookform/resolvers/zod';",
    "import { z } from 'zod';",
    "import { RdsCompForm, RdsCompFormField } from '@waiin/raaghu-react/form';",
    "import { RdsButton, RdsInput } from '@waiin/raaghu-react';",
    '',
    'const schema = z.object({',
    "  username: z.string().trim().min(3, 'Use at least 3 characters'),",
    "  email: z.string().trim().email('Enter a valid email address'),",
    '});',
    '',
    'type SignUpValues = z.infer<typeof schema>;',
    '',
    'export const SignUpForm = ({ createAccount }: { createAccount: (values: SignUpValues) => Promise<{ emailTaken: boolean }> }) => {',
    '  const form = useForm<SignUpValues>({',
    '    resolver: zodResolver(schema),',
    "    defaultValues: { username: '', email: '' },",
    '  });',
    '',
    '  const handleSubmit = async (values: SignUpValues) => {',
    '    const result = await createAccount(values);',
    '    if (result.emailTaken) {',
    "      form.setError('email', { type: 'server', message: 'This email is already registered' }, { shouldFocus: true });",
    '    }',
    '  };',
    '',
    '  return (',
    '    <RdsCompForm form={form} onSubmit={handleSubmit}>',
    fieldCode('username', { label: 'Username', required: args.required, ...shared(args) }, '<RdsInput />'),
    fieldCode('email', firstField(args), '<RdsInput />'),
    '      <RdsButton type="submit" variant="filled" color="primary" loading={form.formState.isSubmitting}>',
    '        Create account',
    '      </RdsButton>',
    '    </RdsCompForm>',
    '  );',
    '};',
  ].join('\n');

export const ServerError: Story = {
  name: 'Server error',
  argTypes: hideOrientation,
  args: {
    label: 'Email',
    helperText: 'Try another address after the error',
    required: true,
    disabled: false,
  },
  render: (args) => <ServerErrorForm {...args} />,
  parameters: { docs: { source: { transform: sourceFrom(serverErrorSource) } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Create account' }));
    const message = await canvas.findByText('This email is already registered', {}, { timeout: 3000 });
    await expect(message).toHaveAttribute('role', 'alert');
  },
};

const accountPlans = [
  { label: 'Free', value: 'free' },
  { label: 'Pro', value: 'pro' },
];

const DisabledForm = (args: FieldArgs) => {
  const form = useForm({
    defaultValues: { accountId: 'ACC-20931', plan: 'pro', active: true, notes: 'Managed by your administrator' },
  });
  return (
    <RdsCompForm form={form} onSubmit={() => undefined} aria-label="Account">
      <RdsCompFormField
        name="accountId"
        {...firstField(args)}
      >
        <RdsInput />
      </RdsCompFormField>
      <RdsCompFormField name="plan" label="Plan" {...shared(args)}>
        <RdsSelect options={accountPlans} />
      </RdsCompFormField>
      <RdsCompFormField name="notes" label="Notes" {...shared(args)}>
        <RdsTextArea rows={2} />
      </RdsCompFormField>
      <RdsCompFormField name="active" {...shared(args)}>
        <RdsSwitch label="Account active" />
      </RdsCompFormField>
    </RdsCompForm>
  );
};

const disabledSource = (args: FieldArgs) =>
  [
    "import { useForm } from 'react-hook-form';",
    "import { RdsCompForm, RdsCompFormField } from '@waiin/raaghu-react/form';",
    "import { RdsInput, RdsSelect, RdsSwitch, RdsTextArea } from '@waiin/raaghu-react';",
    '',
    'const accountPlans = [',
    "  { label: 'Free', value: 'free' },",
    "  { label: 'Pro', value: 'pro' },",
    '];',
    '',
    'export const AccountForm = ({ onSubmit }: { onSubmit: (values: Record<string, unknown>) => void }) => {',
    '  const form = useForm({',
    "    defaultValues: { accountId: 'ACC-20931', plan: 'pro', active: true, notes: 'Managed by your administrator' },",
    '  });',
    '',
    '  return (',
    '    <RdsCompForm form={form} onSubmit={onSubmit}>',
    fieldCode('accountId', firstField(args), '<RdsInput />'),
    fieldCode('plan', { label: 'Plan', ...shared(args) }, '<RdsSelect options={accountPlans} />'),
    fieldCode('notes', { label: 'Notes', ...shared(args) }, '<RdsTextArea rows={2} />'),
    fieldCode('active', shared(args), '<RdsSwitch label="Account active" />'),
    '    </RdsCompForm>',
    '  );',
    '};',
  ].join('\n');

export const Disabled: Story = {
  argTypes: hideOrientation,
  args: {
    label: 'Account ID',
    helperText: 'Set by your administrator',
    required: false,
    disabled: true,
  },
  render: (args) => <DisabledForm {...args} />,
  parameters: { docs: { source: { transform: sourceFrom(disabledSource) } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('textbox', { name: 'Account ID' })).toBeDisabled();
    await expect(canvas.getByRole('textbox', { name: 'Notes' })).toBeDisabled();
  },
};

export const DarkMode: Story = {
  name: 'Dark mode',
  argTypes: hideOrientation,
  render: (args) => <TextWithZodForm {...args} />,
  tags: ['!autodocs'],
  parameters: { docs: { source: { transform: sourceFrom(textWithZodSource) } } },
  decorators: [
    (Story) => {
      const [globals, updateGlobals] = useGlobals();
      const previousTheme = useRef(globals.theme);
      useEffect(() => {
        const restoreTheme = previousTheme.current ?? 'system';
        updateGlobals({ theme: 'dark' });
        return () => updateGlobals({ theme: restoreTheme });
      }, [updateGlobals]);
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save profile' }));
    await expect(await canvas.findByText('Full name is required')).toHaveAttribute('role', 'alert');
  },
};
