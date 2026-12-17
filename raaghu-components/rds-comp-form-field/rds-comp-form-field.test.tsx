import type { ReactNode } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import { readFileSync } from 'fs';
import { join } from 'path';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import RdsCompForm from './rds-comp-form';
import RdsCompFormField from './rds-comp-form-field';
import RdsInput from '../../raaghu-elements/rds-input/rds-input';
import RdsTextArea from '../../raaghu-elements/rds-text-area/rds-text-area';
import RdsSelect from '../../raaghu-elements/rds-select/rds-select';
import RdsAutocomplete from '../../raaghu-elements/rds-autocomplete/rds-autocomplete';
import RdsCheckbox from '../../raaghu-elements/rds-checkbox/rds-checkbox';
import RdsSwitch from '../../raaghu-elements/rds-switch/rds-switch';
import RdsRadio from '../../raaghu-elements/rds-radio/rds-radio';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Enter a valid email'),
  bio: z.string().min(5, 'Bio needs at least 5 characters'),
  country: z.string().min(1, 'Choose a country'),
  city: z.object({ label: z.string() }, { invalid_type_error: 'Choose a city' }),
  terms: z.boolean().refine((v) => v, 'Accept the terms'),
  alerts: z.boolean(),
  plan: z.string().min(1, 'Choose a plan'),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  name: '',
  email: '',
  bio: '',
  country: '',
  city: null as unknown as Values['city'],
  terms: false,
  alerts: false,
  plan: '',
};

const countries = [
  { label: 'India', value: 'in' },
  { label: 'Germany', value: 'de' },
];

const cities = [{ label: 'Pune' }, { label: 'Berlin' }];

interface HarnessProps {
  onSubmit?: (values: Values) => void;
  onReady?: (form: UseFormReturn<Values>) => void;
  disabled?: boolean;
  children?: ReactNode;
}

const Harness = ({ onSubmit = jest.fn(), onReady, disabled, children }: HarnessProps) => {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults, mode: 'onTouched' });
  onReady?.(form);
  return (
    <RdsCompForm form={form} onSubmit={onSubmit} aria-label="Profile">
      <RdsCompFormField name="name" label="Name" helperText="Your full name" required disabled={disabled}>
        <RdsInput />
      </RdsCompFormField>
      <RdsCompFormField name="email" required>
        <RdsInput label="Email" />
      </RdsCompFormField>
      <RdsCompFormField name="bio" label="Bio">
        <RdsTextArea />
      </RdsCompFormField>
      <RdsCompFormField name="country" label="Country">
        <RdsSelect options={countries} placeholder="Select" />
      </RdsCompFormField>
      <RdsCompFormField name="city" label="City">
        <RdsAutocomplete options={cities} />
      </RdsCompFormField>
      <RdsCompFormField name="terms">
        <RdsCheckbox label="I accept the terms" />
      </RdsCompFormField>
      <RdsCompFormField name="alerts">
        <RdsSwitch label="Email alerts" />
      </RdsCompFormField>
      <RdsCompFormField name="plan" label="Plan">
        <RdsRadio options={[{ value: 'free', label: 'Free' }, { value: 'pro', label: 'Pro' }]} />
      </RdsCompFormField>
      {children}
      <button type="submit">Save</button>
    </RdsCompForm>
  );
};

const submit = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Save' }));
};

jest.setTimeout(30000);

describe('RdsCompFormField', () => {
  it('renders the label, required marker and helper text without errors before interaction', () => {
    render(<Harness />);
    const name = screen.getByLabelText(/^Name/);
    expect(name).toHaveAttribute('aria-invalid', 'false');
    expect(name).toHaveAttribute('aria-required', 'true');
    expect(screen.getByText('Your full name')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error only after the field is touched', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const name = screen.getByLabelText(/^Name/);
    await user.type(name, 'a');
    await user.clear(name);
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
    await user.tab();
    const message = await screen.findByText('Name is required');
    expect(message).toHaveAttribute('role', 'alert');
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name.getAttribute('aria-describedby')).toBe(message.id);
    expect(screen.queryByText('Your full name')).not.toBeInTheDocument();
  });

  it('shows every error and focuses the first invalid field on submit', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<Harness onSubmit={onSubmit} />);
    await submit(user);
    await waitFor(() => expect(screen.getByLabelText(/^Name/)).toHaveFocus());
    expect(onSubmit).not.toHaveBeenCalled();
    for (const text of ['Name is required', 'Enter a valid email', 'Bio needs at least 5 characters', 'Choose a country', 'Choose a city', 'Accept the terms', 'Choose a plan']) {
      expect(screen.getByText(text)).toHaveAttribute('role', 'alert');
    }
  });

  it('marks every supported input invalid and points it at its message after submit', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await submit(user);
    await screen.findByText('Name is required');
    const describedText = (el: HTMLElement) =>
      (el.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent)
        .join(' ');
    const bio = screen.getByLabelText('Bio');
    expect(bio).toHaveAttribute('aria-invalid', 'true');
    expect(describedText(bio)).toContain('Bio needs at least 5 characters');
    const country = screen.getAllByRole('combobox').find((el) => el.tagName === 'DIV') as HTMLElement;
    expect(country).toHaveAttribute('aria-invalid', 'true');
    expect(describedText(country)).toContain('Choose a country');
    const city = screen.getAllByRole('combobox').find((el) => el.tagName === 'INPUT') as HTMLElement;
    expect(city).toHaveAttribute('aria-invalid', 'true');
    expect(describedText(city)).toContain('Choose a city');
    const terms = screen.getByRole('checkbox', { name: /I accept the terms/ });
    expect(terms).toHaveAttribute('aria-invalid', 'true');
    expect(describedText(terms)).toContain('Accept the terms');
    const plan = screen.getByRole('radiogroup', { name: 'Plan' });
    expect(plan).toHaveAttribute('aria-invalid', 'true');
    expect(describedText(plan)).toContain('Choose a plan');
  });

  it('submits the values of every supported input', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<Harness onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText(/^Name/), 'Asha');
    await user.type(screen.getByRole('textbox', { name: /^Email/ }), 'asha@example.com');
    await user.type(screen.getByLabelText('Bio'), 'Designer');
    await user.click(screen.getAllByRole('combobox').find((el) => el.tagName === 'DIV') as HTMLElement);
    await user.click(await screen.findByRole('option', { name: 'Germany' }));
    await user.click(screen.getAllByRole('combobox').find((el) => el.tagName === 'INPUT') as HTMLElement);
    await user.click(await screen.findByRole('option', { name: 'Pune' }));
    await user.click(screen.getByRole('checkbox', { name: /I accept the terms/ }));
    await user.click(screen.getByRole('switch', { name: 'Email alerts' }));
    await user.click(screen.getByRole('radio', { name: 'Pro' }));
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({
      name: 'Asha',
      email: 'asha@example.com',
      bio: 'Designer',
      country: 'de',
      city: { label: 'Pune' },
      terms: true,
      alerts: true,
      plan: 'pro',
    });
  });

  it('does not render a second label when the child has its own label', () => {
    render(<Harness />);
    expect(screen.getAllByText('Email')).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: /^Email/ })).toHaveAttribute('aria-required', 'true');
  });

  it('shows server errors set with form.setError', async () => {
    const user = userEvent.setup();
    let api: UseFormReturn<Values> | undefined;
    const onSubmit = jest.fn(() => {
      api?.setError('email', { type: 'server', message: 'Email is already registered' });
    });
    render(<Harness onSubmit={onSubmit} onReady={(form) => { api = form; }} />);
    await user.type(screen.getByLabelText(/^Name/), 'Asha');
    await user.type(screen.getByRole('textbox', { name: /^Email/ }), 'asha@example.com');
    await user.type(screen.getByLabelText('Bio'), 'Designer');
    await user.click(screen.getAllByRole('combobox').find((el) => el.tagName === 'DIV') as HTMLElement);
    await user.click(await screen.findByRole('option', { name: 'India' }));
    await user.click(screen.getAllByRole('combobox').find((el) => el.tagName === 'INPUT') as HTMLElement);
    await user.click(await screen.findByRole('option', { name: 'Berlin' }));
    await user.click(screen.getByRole('checkbox', { name: /I accept the terms/ }));
    await user.click(screen.getByRole('radio', { name: 'Free' }));
    await submit(user);
    const message = await screen.findByText('Email is already registered');
    expect(message).toHaveAttribute('role', 'alert');
    expect(screen.getByRole('textbox', { name: /^Email/ })).toHaveAttribute('aria-invalid', 'true');
  });

  it('disables the input when disabled is set', () => {
    const { container } = render(<Harness disabled />);
    expect(screen.getByLabelText(/^Name/)).toBeDisabled();
    expect(container.querySelectorAll('.rds-comp-form-field--disabled')).toHaveLength(1);
  });

  it('makes text inputs read-only and still submits their values', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    const ReadOnlyForm = () => {
      const form = useForm({ defaultValues: { id: 'ACC-1', notes: 'Managed', code: 'X1' } });
      return (
        <RdsCompForm form={form} onSubmit={onSubmit}>
          <RdsCompFormField name="id" label="Account ID" readOnly>
            <RdsInput />
          </RdsCompFormField>
          <RdsCompFormField name="notes" label="Notes" readOnly>
            <RdsTextArea />
          </RdsCompFormField>
          <RdsCompFormField name="code" label="Code" readOnly>
            <input />
          </RdsCompFormField>
          <button type="submit">Save</button>
        </RdsCompForm>
      );
    };
    render(<ReadOnlyForm />);
    expect(screen.getByRole('textbox', { name: 'Account ID' })).toHaveAttribute('readonly');
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute('readonly');
    expect(screen.getByRole('textbox', { name: 'Code' })).toHaveAttribute('readonly');
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ id: 'ACC-1', notes: 'Managed', code: 'X1' });
  });

  it('passes placeholder to the child input unless the child sets its own', () => {
    const PlaceholderForm = () => {
      const form = useForm({ defaultValues: { name: '', bio: '', code: '' } });
      return (
        <RdsCompForm form={form} onSubmit={jest.fn()}>
          <RdsCompFormField name="name" label="Name" placeholder="Asha Patel">
            <RdsInput />
          </RdsCompFormField>
          <RdsCompFormField name="bio" label="Bio" placeholder="About you">
            <RdsTextArea />
          </RdsCompFormField>
          <RdsCompFormField name="code" label="Code" placeholder="Field hint">
            <input placeholder="Own hint" />
          </RdsCompFormField>
        </RdsCompForm>
      );
    };
    render(<PlaceholderForm />);
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('placeholder', 'Asha Patel');
    expect(screen.getByRole('textbox', { name: 'Bio' })).toHaveAttribute('placeholder', 'About you');
    expect(screen.getByRole('textbox', { name: 'Code' })).toHaveAttribute('placeholder', 'Own hint');
  });

  it('passes size to the child input and the render prop', () => {
    const renderGroup = jest.fn(() => null);
    const SizeForm = () => {
      const form = useForm({ defaultValues: { name: '', country: '', tags: [] } });
      return (
        <RdsCompForm form={form} onSubmit={jest.fn()}>
          <RdsCompFormField name="name" label="Name" size="large">
            <RdsInput />
          </RdsCompFormField>
          <RdsCompFormField name="country" label="Country" size="large">
            <RdsSelect options={countries} />
          </RdsCompFormField>
          <RdsCompFormField name="tags" label="Tags" size="small" group render={renderGroup} />
        </RdsCompForm>
      );
    };
    const { container } = render(<SizeForm />);
    expect(container.querySelector('.rds-input--large')).toBeInTheDocument();
    expect(container.querySelector('.rds-select .MuiInputBase-sizeSmall')).not.toBeInTheDocument();
    expect(renderGroup).toHaveBeenCalledWith(expect.objectContaining({ size: 'small' }));
  });

  it('lays out radio options and groups in a row when orientation is horizontal', () => {
    const OrientationForm = () => {
      const form = useForm({ defaultValues: { plan: '', tags: [] } });
      return (
        <RdsCompForm form={form} onSubmit={jest.fn()}>
          <RdsCompFormField name="plan" label="Plan" orientation="horizontal">
            <RdsRadio options={[{ value: 'free', label: 'Free' }, { value: 'pro', label: 'Pro' }]} />
          </RdsCompFormField>
          <RdsCompFormField name="tags" label="Tags" orientation="horizontal" group render={() => <span>tag</span>} />
        </RdsCompForm>
      );
    };
    const { container } = render(<OrientationForm />);
    expect(container.querySelector('.MuiFormGroup-row')).toHaveTextContent('Free');
    expect(container.querySelector('.rds-comp-form-field__group--horizontal')).toHaveTextContent('tag');
  });

  it('passes field props, id and ARIA attributes to a render prop', async () => {
    const user = userEvent.setup();
    const TagsForm = ({ onSubmit }: { onSubmit: (values: { tags: string[] }) => void }) => {
      const form = useForm<{ tags: string[] }>({
        resolver: zodResolver(z.object({ tags: z.array(z.string()).min(1, 'Pick at least one tag') })),
        defaultValues: { tags: [] },
      });
      return (
        <RdsCompForm form={form} onSubmit={onSubmit}>
          <RdsCompFormField
            name="tags"
            label="Tags"
            group
            render={({ field, ariaProps }) => (
              <>
                {['react', 'vue'].map((tag) => (
                  <RdsCheckbox
                    key={tag}
                    label={tag}
                    name={field.name}
                    checked={field.value.includes(tag)}
                    onBlur={field.onBlur}
                    onChange={(_, checked) =>
                      field.onChange(checked ? [...field.value, tag] : field.value.filter((t: string) => t !== tag))
                    }
                    slotProps={{ input: { ...ariaProps } }}
                  />
                ))}
              </>
            )}
          />
          <button type="submit">Save</button>
        </RdsCompForm>
      );
    };
    const onSubmit = jest.fn();
    render(<TagsForm onSubmit={onSubmit} />);
    expect(screen.getByRole('group', { name: 'Tags' })).toBeInTheDocument();
    await submit(user);
    expect(await screen.findByText('Pick at least one tag')).toHaveAttribute('role', 'alert');
    expect(screen.getByRole('checkbox', { name: 'react' })).toHaveFocus();
    await user.click(screen.getByRole('checkbox', { name: 'vue' }));
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ tags: ['vue'] });
  });

  it('wires a native input with value, handlers, id and ARIA attributes', async () => {
    const user = userEvent.setup();
    const NativeForm = () => {
      const form = useForm<{ code: string }>({ defaultValues: { code: '' } });
      return (
        <RdsCompForm form={form} onSubmit={jest.fn()}>
          <RdsCompFormField name="code" label="Code" rules={{ required: 'Code is required' }}>
            <input />
          </RdsCompFormField>
          <button type="submit">Save</button>
        </RdsCompForm>
      );
    };
    render(<NativeForm />);
    await submit(user);
    const input = screen.getByLabelText('Code');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('name', 'code');
    expect(screen.getByRole('alert')).toHaveTextContent('Code is required');
  });

  it('calls the child onChange as well as the form handler', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const Single = () => {
      const form = useForm<{ name: string }>({ defaultValues: { name: '' } });
      return (
        <RdsCompForm form={form} onSubmit={jest.fn()}>
          <RdsCompFormField name="name" label="Name">
            <RdsInput onChange={onChange} />
          </RdsCompFormField>
        </RdsCompForm>
      );
    };
    render(<Single />);
    await user.type(screen.getByLabelText('Name'), 'ab');
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText('Name')).toHaveValue('ab');
  });

  it('calls onInvalid with the errors when validation fails', async () => {
    const user = userEvent.setup();
    const onInvalid = jest.fn();
    const Single = () => {
      const form = useForm<{ name: string }>({ defaultValues: { name: '' } });
      return (
        <RdsCompForm form={form} onSubmit={jest.fn()} onInvalid={onInvalid} className="custom">
          <RdsCompFormField name="name" label="Name" rules={{ required: 'Name is required' }}>
            <RdsInput />
          </RdsCompFormField>
          <button type="submit">Save</button>
        </RdsCompForm>
      );
    };
    const { container } = render(<Single />);
    const form = container.querySelector('form') as HTMLFormElement;
    expect(form).toHaveClass('rds-comp-form', 'custom');
    expect(form).toHaveAttribute('novalidate');
    await submit(user);
    await waitFor(() => expect(onInvalid).toHaveBeenCalled());
    expect(onInvalid.mock.calls[0][0].name.message).toBe('Name is required');
  });

  it('clears the error once the value becomes valid', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await submit(user);
    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^Name/), 'Asha');
    await waitFor(() => expect(screen.queryByText('Name is required')).not.toBeInTheDocument());
    expect(screen.getByText('Your full name')).toBeInTheDocument();
  });

  it('has no axe violations before and after submit', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
    await submit(user);
    await screen.findByText('Name is required');
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it('keeps react-hook-form out of the package root entry', () => {
    const root = join(__dirname, '..', '..');
    for (const barrel of ['index.ts', 'raaghu-components/index.ts', 'raaghu-elements/index.ts']) {
      const source = readFileSync(join(root, barrel), 'utf8');
      expect(source).not.toMatch(/rds-comp-form-field|react-hook-form/);
    }
  });

  it('exports the form components from the form subpath entry', async () => {
    const entry = await import('../../form');
    expect(entry.RdsCompForm).toBe(RdsCompForm);
    expect(entry.RdsCompFormField).toBe(RdsCompFormField);
  });

  it('uses only design tokens in its styles', () => {
    const scss = readFileSync(join(__dirname, 'rds-comp-form-field.scss'), 'utf8');
    expect(scss).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|!important|data-theme/);
  });
});
