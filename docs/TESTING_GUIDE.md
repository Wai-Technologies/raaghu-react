# Raaghu Design System - Testing Guide

## Overview

This guide covers the comprehensive testing strategy for the Raaghu Component Library, ensuring world-class quality and reliability across all components.

## Table of Contents

- [Testing Philosophy](#testing-philosophy)
- [Testing Stack](#testing-stack)
- [Test Types](#test-types)
- [Writing Tests](#writing-tests)
- [Coverage Requirements](#coverage-requirements)
- [Best Practices](#best-practices)
- [Accessibility Testing](#accessibility-testing)
- [Visual Testing](#visual-testing)
- [Debugging Tests](#debugging-tests)
- [Quick Reference](#quick-reference)
- [Which Test Framework Should I Use?](#which-test-framework-should-i-use)

## Testing Philosophy

Our testing approach follows the **Testing Trophy** methodology:

```
    /\
   /  \    E2E Tests (5%)
  /____\   
 /      \   Integration Tests (15%)
/________\  Unit Tests (80%)
```

### Principles

1. **Test Behavior, Not Implementation**: Focus on what the component does, not how it does it
2. **User-Centric Testing**: Write tests from the user's perspective
3. **Maintainable Tests**: Tests should be easy to read, write, and maintain
4. **Fast Feedback**: Tests should run quickly and provide immediate feedback
5. **Comprehensive Coverage**: Aim for 85%+ code coverage with meaningful tests

## Testing Stack

### Core Testing Libraries

```json
{
  "@testing-library/react": "^16.1.0",
  "@testing-library/jest-dom": "^6.6.3",
  "@testing-library/user-event": "^14.5.2",
  "jest": "^29.7.0",
  "ts-jest": "^29.2.5"
}
```

### Additional Testing Tools

`jest-axe` (accessibility), `jest-environment-jsdom`, `jest-canvas-mock` (charts) and Storybook's test utilities. Versions are in `package.json`.

## Test Types

### 1. Unit Tests

**Purpose**: Test individual components in isolation

**Location**: `{component-name}/{component-name}.test.tsx`

**Example**:
```typescript
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import RdsButton from './rds-button';

describe('RdsButton', () => {
  it('renders with correct label', () => {
    render(<RdsButton label="Click Me" />);
    expect(screen.getByText('Click Me')).toBeInTheDocument();
  });

  it('handles click events', () => {
    const handleClick = jest.fn();
    render(<RdsButton label="Click Me" onClick={handleClick} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### 2. Integration Tests

**Purpose**: Test component interactions and data flow

**Location**: `src/integration/{feature}.test.tsx`

**Example**:
```typescript
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import RdsTextField from '../rds-text-field/rds-text-field';
import RdsButton from '../rds-button/rds-button';

describe('Form Integration', () => {
  it('submits form with field values', async () => {
    const TestForm = () => {
      const methods = useForm();
      return (
        <FormProvider {...methods}>
          <form onSubmit={methods.handleSubmit(() => {})}>
            <RdsTextField name="email" label="Email" />
            <RdsButton type="submit" label="Submit" />
          </form>
        </FormProvider>
      );
    };

    render(<TestForm />);
    // Test form submission logic
  });
});
```

### 3. Visual Tests (Storybook)

**Purpose**: Test visual appearance and interactions

**Location**: `{component-name}/{component-name}.stories.tsx`

**Example**:
```typescript
import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from '@storybook/test';
import RdsButton from './rds-button';

const meta: Meta<typeof RdsButton> = {
  title: 'Elements/Button',
  component: RdsButton,
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    label: 'Primary Button',
    variant: 'contained'
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button');
    
    await expect(button).toBeInTheDocument();
    await expect(button).toHaveClass('MuiButton-contained');
  },
};
```

## Writing Tests

### Test Structure (AAA Pattern)

```typescript
describe('Component Name', () => {
  it('should behave in expected way when given input', () => {
    // Arrange
    const props = { label: 'Test' };
    
    // Act
    render(<Component {...props} />);
    
    // Assert
    expect(screen.getByText('Test')).toBeInTheDocument();
  });
});
```

### Common Test Patterns

#### 1. Rendering Tests
```typescript
it('renders with default props', () => {
  render(<RdsButton />);
  expect(screen.getByRole('button')).toBeInTheDocument();
});
```

#### 2. Props Testing
```typescript
it('applies custom className', () => {
  render(<RdsButton className="custom-class" />);
  expect(screen.getByRole('button')).toHaveClass('custom-class');
});
```

#### 3. Event Handling
```typescript
it('calls onClick when clicked', () => {
  const handleClick = jest.fn();
  render(<RdsButton onClick={handleClick} />);
  
  fireEvent.click(screen.getByRole('button'));
  expect(handleClick).toHaveBeenCalledTimes(1);
});
```

#### 4. Conditional Rendering
```typescript
it('shows loading state', () => {
  render(<RdsButton isLoading label="Submit" />);
  expect(screen.getByRole('button')).toBeDisabled();
  expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
});
```

#### 5. Async Testing
```typescript
it('handles async operations', async () => {
  const asyncHandler = jest.fn().mockResolvedValue('success');
  render(<RdsButton onClick={asyncHandler} />);
  
  fireEvent.click(screen.getByRole('button'));
  await waitFor(() => {
    expect(asyncHandler).toHaveBeenCalled();
  });
});
```

## Coverage Requirements

### Coverage thresholds

Jest fails below these global thresholds (`jest.config.js`). Raise them as coverage improves; never lower them.

| Branches | Functions | Lines | Statements |
|---|---|---|---|
| 75% | 62% | 77% | 76% |

```bash
npm run test:coverage            # Jest, report in coverage/
npm run test:storybook:coverage  # Vitest story tests
```

## Best Practices

### 1. Test Naming

```typescript
// ✅ Good - Descriptive and specific
it('disables button when isLoading is true')
it('calls onSubmit with form data when valid')
it('shows error message when validation fails')

// ❌ Bad - Vague or implementation-focused
it('works correctly')
it('handles state change')
it('tests the function')
```

### 2. Test Organization

```typescript
describe('RdsButton', () => {
  describe('rendering', () => {
    it('renders with label');
    it('renders with children');
  });

  describe('interactions', () => {
    it('handles click events');
    it('handles keyboard navigation');
  });

  describe('states', () => {
    it('shows loading state');
    it('shows disabled state');
  });
});
```

### 3. Custom Render Helper

```typescript
// test-utils.tsx
import { render as rtlRender } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { theme } from '../src/theme';

function render(ui: React.ReactElement, options = {}) {
  return rtlRender(
    <ThemeProvider theme={theme}>
      {ui}
    </ThemeProvider>,
    options
  );
}

export * from '@testing-library/react';
export { render };
```

### 4. Mock Guidelines

```typescript
// Mock external dependencies
jest.mock('../api/client', () => ({
  fetchData: jest.fn()
}));

// Mock complex components
jest.mock('./ComplexChild', () => {
  return function MockComplexChild(props: any) {
    return <div data-testid="complex-child" {...props} />;
  };
});
```

## Accessibility Testing

### Using jest-axe

```typescript
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

describe('Accessibility', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<RdsButton label="Accessible Button" />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

### Manual Accessibility Tests

```typescript
it('has proper ARIA attributes', () => {
  render(<RdsButton label="Submit" aria-describedby="help-text" />);
  const button = screen.getByRole('button');
  
  expect(button).toHaveAttribute('aria-describedby', 'help-text');
  expect(button).toHaveAccessibleName('Submit');
});

it('supports keyboard navigation', () => {
  const handleClick = jest.fn();
  render(<RdsButton onClick={handleClick} />);
  
  const button = screen.getByRole('button');
  fireEvent.keyDown(button, { key: 'Enter', code: 'Enter' });
  expect(handleClick).toHaveBeenCalled();
});
```

## Visual Testing

### Storybook Interaction Tests

```typescript
export const InteractionTest: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    
    // Test initial state
    const button = canvas.getByRole('button');
    await expect(button).toBeVisible();
    
    // Test interaction
    await userEvent.click(button);
    await expect(button).toHaveFocus();
  },
};
```

## Debugging Tests

### Common Debugging Techniques

```typescript
// 1. Use screen.debug() to see rendered output
it('debugs rendering issues', () => {
  render(<Component />);
  screen.debug(); // Prints DOM to console
});

// 2. Use logRoles to see available roles
it('finds the right query', () => {
  const { container } = render(<Component />);
  logRoles(container);
});

// 3. Use queries with getAllBy for debugging
it('debugs multiple elements', () => {
  render(<ComponentWithMultipleButtons />);
  const buttons = screen.getAllByRole('button');
  console.log(buttons.map(b => b.textContent));
});
```

### Test Environment Issues

```typescript
// Mock window objects that might be missing in test environment
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});
```

## Quick Reference

### Essential Commands

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- rds-button.test.tsx

# Run tests matching pattern
npm test -- --testNamePattern="renders"

# Update snapshots
npm test -- --updateSnapshot
```

### Useful Queries

```typescript
// By Role (Preferred)
screen.getByRole('button')
screen.getByRole('textbox', { name: /email/i })

// By Label Text
screen.getByLabelText(/password/i)

// By Placeholder
screen.getByPlaceholderText(/search/i)

// By Text Content
screen.getByText(/submit/i)

// By Test ID (Last Resort)
screen.getByTestId('custom-element')
```

This comprehensive testing guide ensures our component library maintains world-class quality standards through rigorous testing practices.

---

## Which Test Framework Should I Use?

This repo uses three testing frameworks, each with a distinct role. Use the right one for the right job.

### Decision Table

| What you're testing | Framework to use | Config file |
|---------------------|-----------------|-------------|
| Component logic, props, events, accessibility | **Jest** + React Testing Library | `jest.config.js` |
| Storybook story interactions and UI state | **Vitest** (via Storybook addon-vitest) | `vitest.config.ts` |
| Visual / interaction smoke checks | **Vitest** Storybook tests | `npm run test:storybook` / `npm run test:visual` |

---

### Jest — Unit & Integration Tests

**When**: Writing a `.test.tsx` file colocated with a component.

**Runs via**: `npm test`

**Best for**:
- Rendering tests (`render`, `screen.getByRole`)
- Event handling (`fireEvent`, `userEvent`)
- Accessibility checks (`jest-axe`)
- Prop validation
- State and lifecycle

```bash
npm test                          # run all Jest tests
npm test -- rds-button.test.tsx   # run one file
npm run test:coverage             # run with coverage report
```

---

### Vitest — Storybook Story Tests

**When**: Adding a `play()` function to a `.stories.tsx` file.

**Runs via**: `npm run test:storybook` or the Storybook UI (addon-vitest panel)

**Best for**:
- Testing visual states defined in stories
- Interaction sequences (click, type, focus)
- Storybook-specific assertions (`within(canvasElement)`)

```bash
npm run test:storybook            # run all story tests headlessly
```

Story tests are co-located with stories (the `play` function in each `StoryObj`). They run in the Storybook preview environment, so they can test real rendered output including CSS.

---

### Quick Rule

> Write **Jest** tests first. Add a **Storybook play function** if the interaction is better shown visually. Run **`npm run test:storybook`** for story interaction / visual smoke checks.
