import type { StrictArgTypes } from 'storybook/internal/types';
import { sanitizeArrayArgs, typeSummaryAllowsString } from './sanitize-react-node-args';

describe('typeSummaryAllowsString', () => {
  it('is true for string unions with array', () => {
    expect(typeSummaryAllowsString('string | string[]')).toBe(true);
    expect(typeSummaryAllowsString('string[] | string')).toBe(true);
  });

  it('is false for array-only summaries', () => {
    expect(typeSummaryAllowsString('string[]')).toBe(false);
    expect(typeSummaryAllowsString('number[]')).toBe(false);
  });
});

describe('sanitizeArrayArgs', () => {
  const stringOrStrings: StrictArgTypes = {
    content: { table: { type: { summary: 'string | string[]' } } },
  };

  const stringsOnly: StrictArgTypes = {
    items: { table: { type: { summary: 'string[]' } } },
  };

  it('keeps a string value for string | string[] props', () => {
    const result = sanitizeArrayArgs({ content: 'QA CHANGED TEXT' }, stringOrStrings);
    expect(result.content).toBe('QA CHANGED TEXT');
  });

  it('keeps newline characters in string content', () => {
    const result = sanitizeArrayArgs({ content: 'Line one\nLine two' }, stringOrStrings);
    expect(result.content).toBe('Line one\nLine two');
  });

  it('clears a non-array value for string[] props', () => {
    const result = sanitizeArrayArgs({ items: 'not-an-array' }, stringsOnly);
    expect(result.items).toBeUndefined();
  });

  it('leaves array values unchanged for string[] props', () => {
    const result = sanitizeArrayArgs({ items: ['a', 'b'] }, stringsOnly);
    expect(result.items).toEqual(['a', 'b']);
  });
});