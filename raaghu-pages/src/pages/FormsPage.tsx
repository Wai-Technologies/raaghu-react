import { useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import RdsCompForm from '@raaghu/components/rds-comp-form-field/rds-comp-form';
import RdsCompFormField, {
  type RdsCompFormFieldSize,
} from '@raaghu/components/rds-comp-form-field/rds-comp-form-field';
import RdsInput from '@raaghu/elements/rds-input/rds-input';
import RdsTextArea from '@raaghu/elements/rds-text-area/rds-text-area';
import RdsSelect from '@raaghu/elements/rds-select/rds-select';
import RdsAutocomplete from '@raaghu/elements/rds-autocomplete/rds-autocomplete';
import RdsCheckbox from '@raaghu/elements/rds-checkbox/rds-checkbox';
import RdsSwitch from '@raaghu/elements/rds-switch/rds-switch';
import RdsRadio from '@raaghu/elements/rds-radio/rds-radio';
import RdsButton from '@raaghu/elements/rds-button/rds-button';
import RdsTypography from '@raaghu/elements/rds-typography/rds-typography';
import RdsBox from '@raaghu/elements/rds-box/rds-box';
import RdsContainer from '@raaghu/elements/rds-container/rds-container';
import RdsPaper from '@raaghu/elements/rds-paper/rds-paper';
import { useRaaghuTheme } from '@raaghu/themes/src/provider/RaaghuThemeProvider';
import type { RaaghuThemeMode } from '@raaghu/themes/src/provider/theme-utils';

const countries = [
  { label: 'India', value: 'in' },
  { label: 'Germany', value: 'de' },
  { label: 'United States', value: 'us' },
];

const cities = [{ label: 'Pune' }, { label: 'Berlin' }, { label: 'New York' }];

const plans = [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
  { value: 'team', label: 'Team' },
];

const interestOptions = ['Design', 'Engineering', 'Product', 'Research'];

const themeOptions = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'system' },
];

const sizeOptions = [
  { label: 'Small', value: 'small' },
  { label: 'Medium', value: 'medium' },
  { label: 'Large', value: 'large' },
];

const takenEmails = ['taken@example.com'];

const schema = z.object({
  name: z.string().trim().min(1, 'Full name is required'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  phone: z.string().regex(/^(\+\d{12}|\d{10})$/, 'Enter a 10-digit phone number'),
  country: z.string().min(1, 'Choose a country'),
  city: z.object({ label: z.string() }, { invalid_type_error: 'Choose a city' }),
  plan: z.string().min(1, 'Choose a plan'),
  bio: z.string().trim().min(10, 'Write at least 10 characters'),
  website: z.string().url('Enter a full URL, for example https://example.com').or(z.literal('')),
  interests: z.array(z.string()).min(1, 'Pick at least one interest'),
  newsletter: z.boolean(),
  terms: z.boolean().refine((accepted) => accepted, 'Accept the terms to continue'),
});

type AccountValues = z.infer<typeof schema>;

const emptyValues: AccountValues = {
  name: '',
  email: '',
  phone: '',
  country: '',
  city: null as unknown as AccountValues['city'],
  plan: '',
  bio: '',
  website: '',
  interests: [],
  newsletter: false,
  terms: false,
};

const sampleValues: AccountValues = {
  name: 'Asha Patel',
  email: 'asha@example.com',
  phone: '9876543210',
  country: 'in',
  city: { label: 'Pune' },
  plan: 'pro',
  bio: 'Product designer who loves accessible forms.',
  website: 'https://example.com',
  interests: ['Design', 'Research'],
  newsletter: true,
  terms: true,
};

export default function FormsPage() {
  const { mode, setMode } = useRaaghuTheme();
  const [disabled, setDisabled] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [horizontal, setHorizontal] = useState(true);
  const [size, setSize] = useState<RdsCompFormFieldSize>('medium');
  const [submitted, setSubmitted] = useState<AccountValues>();
  const [invalidFields, setInvalidFields] = useState<string[]>([]);

  const form = useForm<AccountValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
    mode: 'onTouched',
  });

  const orientation = horizontal ? 'horizontal' : 'vertical';
  const shared = { disabled, readOnly, size };

  const onSubmit = async (values: AccountValues) => {
    setInvalidFields([]);
    setSubmitted(undefined);
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (takenEmails.includes(values.email)) {
      form.setError('email', { type: 'server', message: 'This email is already registered' }, { shouldFocus: true });
      return;
    }
    setSubmitted(values);
  };

  const onInvalid = (errors: FieldErrors<AccountValues>) => {
    setSubmitted(undefined);
    setInvalidFields(Object.keys(errors));
  };

  const reset = (values: AccountValues) => {
    form.reset(values);
    setSubmitted(undefined);
    setInvalidFields([]);
  };

  return (
    <RdsContainer maxWidth="md" sx={{ py: 'var(--rds-spacing-xl)' }}>
      <RdsBox sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--rds-spacing-lg)' }}>
        <RdsBox>
          <RdsTypography variant="h4">Form field test page</RdsTypography>
          <RdsTypography variant="body2" color="textSecondary">
            Submit the empty form to see every validation message. Use taken@example.com to get a server error.
          </RdsTypography>
        </RdsBox>

      

        <RdsPaper variant="outlined" sx={{ p: 'var(--rds-spacing-lg)' }}>
          <RdsCompForm form={form} onSubmit={onSubmit} onInvalid={onInvalid} aria-label="Create account">
            <RdsBox
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 'var(--rds-spacing-md)',
              }}
            >
              <RdsCompFormField
                name="name"
                label="Full name"
                helperText="As shown on your ID"
                placeholder="Asha Patel"
                required
                {...shared}
              >
                <RdsInput />
              </RdsCompFormField>
              <RdsCompFormField
                name="email"
                label="Email"
                helperText="We never share your email"
                placeholder="name@example.com"
                required
                {...shared}
              >
                <RdsInput />
              </RdsCompFormField>
              <RdsCompFormField
                name="phone"
                label="Phone number"
                helperText="10 digits, or + and 12 digits"
                required
                {...shared}
              >
                <RdsInput layout="phone number" />
              </RdsCompFormField>
              <RdsCompFormField name="website" label="Website" helperText="Optional" placeholder="https://" {...shared}>
                <RdsInput />
              </RdsCompFormField>
              <RdsCompFormField
                name="country"
                label="Country"
                helperText="Where you live"
                placeholder="Select a country"
                required
                {...shared}
              >
                <RdsSelect options={countries} />
              </RdsCompFormField>
              <RdsCompFormField name="city" label="City" placeholder="Search a city" required {...shared}>
                <RdsAutocomplete options={cities} />
              </RdsCompFormField>
            </RdsBox>

            <RdsCompFormField name="plan" label="Plan" required orientation={orientation} {...shared}>
              <RdsRadio options={plans} />
            </RdsCompFormField>

            <RdsCompFormField
              name="bio"
              label="Short bio"
              helperText="At least 10 characters"
              placeholder="Tell us about yourself"
              required
              {...shared}
            >
              <RdsTextArea rows={3} />
            </RdsCompFormField>

            <RdsCompFormField
              name="interests"
              label="Interests"
              helperText="Pick one or more"
              required
              group
              orientation={orientation}
              {...shared}
              render={({ field, ariaProps, size: fieldSize }) => (
                <>
                  {interestOptions.map((option) => (
                    <RdsCheckbox
                      key={option}
                      label={option}
                      name={field.name}
                      size={fieldSize === 'large' ? 'medium' : fieldSize}
                      checked={field.value.includes(option)}
                      disabled={field.disabled}
                      onBlur={field.onBlur}
                      onChange={(_, checked) =>
                        field.onChange(
                          checked ? [...field.value, option] : field.value.filter((item) => item !== option),
                        )
                      }
                      slotProps={{ input: { ...ariaProps } }}
                    />
                  ))}
                </>
              )}
            />

            <RdsCompFormField name="newsletter" {...shared}>
              <RdsSwitch label="Send me the monthly newsletter" />
            </RdsCompFormField>
            <RdsCompFormField name="terms" required {...shared}>
              <RdsCheckbox label="I accept the terms and conditions" />
            </RdsCompFormField>

            <RdsBox sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--rds-spacing-sm)' }}>
              <RdsButton type="submit" variant="filled" color="primary" loading={form.formState.isSubmitting}>
                Create account
              </RdsButton>
              <RdsButton type="button" variant="outlined" color="primary" onClick={() => reset(sampleValues)}>
                Fill sample data
              </RdsButton>
              <RdsButton type="button" variant="transparent" color="primary" onClick={() => reset(emptyValues)}>
                Reset
              </RdsButton>
            </RdsBox>
          </RdsCompForm>
        </RdsPaper>

        {invalidFields.length > 0 && (
          <RdsPaper variant="outlined" sx={{ p: 'var(--rds-spacing-md)' }}>
            <RdsTypography variant="subtitle2">Invalid fields</RdsTypography>
            <RdsTypography variant="body2">{invalidFields.join(', ')}</RdsTypography>
          </RdsPaper>
        )}

        {submitted && (
          <RdsPaper variant="outlined" sx={{ p: 'var(--rds-spacing-md)' }}>
            <RdsTypography variant="subtitle2">Submitted values</RdsTypography>
            <RdsTypography variant="body2" component="pre" role="status">
              {JSON.stringify(submitted, null, 2)}
            </RdsTypography>
          </RdsPaper>
        )}
      </RdsBox>
    </RdsContainer>
  );
}
