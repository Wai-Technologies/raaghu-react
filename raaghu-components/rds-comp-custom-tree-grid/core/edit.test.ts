import { setGridFormatLocale } from './format';
import {
  applyDraft,
  changedFields,
  isColumnEditable,
  parseDraft,
  parseEditorValue,
  resolveEditType,
  toEditorInput,
  validateDraft,
  validateValue,
} from './edit';
import type { GridColumn } from './types';

interface Row {
  id: string;
  name?: unknown;
  qty?: unknown;
  extra?: unknown;
}

beforeEach(() => setGridFormatLocale('en-US'));
afterAll(() => setGridFormatLocale(undefined));

describe('isColumnEditable', () => {
  const row: Row = { id: '1' };

  it('is editable by default and respects flags', () => {
    expect(isColumnEditable({ field: 'a' }, row)).toBe(true);
    expect(isColumnEditable({ field: 'a', allowEditing: true }, row)).toBe(true);
    expect(isColumnEditable({ field: 'a', allowEditing: false }, row)).toBe(false);
    expect(isColumnEditable({ field: 'a', visible: false }, row)).toBe(false);
  });

  it('asks a function per row', () => {
    const col: GridColumn<Row> = { field: 'a', allowEditing: (r) => r.id === '1' };
    expect(isColumnEditable(col, row)).toBe(true);
    expect(isColumnEditable(col, { id: '2' })).toBe(false);
  });
});

describe('resolveEditType', () => {
  it('uses editType, then options, then the data type', () => {
    expect(resolveEditType({ field: 'a', editType: 'textarea', type: 'number' })).toBe('textarea');
    expect(resolveEditType({ field: 'a', editOptions: [{ value: 1, label: 'One' }] })).toBe(
      'select'
    );
    expect(resolveEditType({ field: 'a', type: 'number' })).toBe('number');
    expect(resolveEditType({ field: 'a', type: 'date' })).toBe('date');
    expect(resolveEditType({ field: 'a', type: 'boolean' })).toBe('boolean');
    expect(resolveEditType({ field: 'a', type: 'string' })).toBe('text');
    expect(resolveEditType({ field: 'a' })).toBe('text');
  });
});

describe('parseEditorValue', () => {
  it('parses numbers', () => {
    expect(parseEditorValue('number', '')).toBeNull();
    expect(parseEditorValue('number', null)).toBeNull();
    expect(parseEditorValue('number', undefined)).toBeNull();
    expect(parseEditorValue('number', '   ')).toBeNull();
    expect(parseEditorValue('number', 4)).toBe(4);
    expect(parseEditorValue('number', '1,234.5')).toBe(1234.5);
    expect(parseEditorValue('number', '37%')).toBeCloseTo(0.37);
    expect(parseEditorValue('number', 'abc')).toBe('abc');
  });

  it('parses numbers in the grid locale', () => {
    setGridFormatLocale('de-DE');
    expect(parseEditorValue('number', '1.234,5')).toBe(1234.5);
  });

  it('parses booleans', () => {
    expect(parseEditorValue('boolean', true)).toBe(true);
    expect(parseEditorValue('boolean', '')).toBe(false);
    expect(parseEditorValue('boolean', null)).toBe(false);
    expect(parseEditorValue('boolean', undefined)).toBe(false);
    expect(parseEditorValue('boolean', 0)).toBe(false);
    expect(parseEditorValue('boolean', 2)).toBe(true);
    expect(parseEditorValue('boolean', 'Yes')).toBe(true);
    expect(parseEditorValue('boolean', 'off')).toBe(false);
    expect(parseEditorValue('boolean', 'maybe')).toBe('maybe');
  });

  it('parses dates keeping the original shape', () => {
    const d = new Date(2026, 2, 4);
    expect(parseEditorValue('date', '')).toBeNull();
    expect(parseEditorValue('date', null)).toBeNull();
    expect(parseEditorValue('date', undefined)).toBeNull();
    expect(parseEditorValue('date', d)).toBe(d);
    expect(parseEditorValue('date', 'nope')).toBe('nope');
    expect(parseEditorValue('date', '2026-03-04', new Date(2020, 0, 1))).toEqual(d);
    expect(parseEditorValue('date', '2026-03-04', '2020-01-01')).toBe('2026-03-04');
    expect(parseEditorValue('date', '2026-03-04')).toBe('2026-03-04');
    expect(parseEditorValue('date', '03/04/2026', '2020-01-01')).toBe('2026-03-04');
    expect(parseEditorValue('date', '2026-03-04', '2020-01-01T10:00:00Z')).toBe(d.toISOString());
  });

  it('passes text and select values through', () => {
    expect(parseEditorValue('text', 'abc')).toBe('abc');
    expect(parseEditorValue('select', 5)).toBe(5);
  });
});

describe('parseDraft', () => {
  const cols: GridColumn<Row>[] = [
    { field: 'qty', type: 'number' },
    { field: 'name', editor: () => null },
    { field: 'extra', type: 'date' },
  ];
  const row: Row = { id: '1', qty: 1, extra: '2020-01-01T00:00:00Z' };

  it('parses each field with its editor type', () => {
    expect(parseDraft(cols, row, { qty: '2,5', name: 'raw' })).toEqual({ qty: 25, name: 'raw' });
  });

  it('keeps custom editor values untouched', () => {
    expect(parseDraft(cols, row, { name: '12' })).toEqual({ name: '12' });
  });

  it('uses the current cell value as the date shape and passes extra fields through', () => {
    const out = parseDraft(cols, row, { extra: '2026-03-04', hidden: 'x' });
    expect(out.extra).toBe(new Date(2026, 2, 4).toISOString());
    expect(out.hidden).toBe('x');
  });

  it('returns an empty object for an empty draft', () => {
    expect(parseDraft(cols, row, {})).toEqual({});
  });
});

describe('toEditorInput', () => {
  it('maps values to input text', () => {
    expect(toEditorInput('boolean', 1)).toBe(true);
    expect(toEditorInput('boolean', null)).toBe(false);
    expect(toEditorInput('text', null)).toBe('');
    expect(toEditorInput('text', undefined)).toBe('');
    expect(toEditorInput('text', 12)).toBe('12');
    expect(toEditorInput('date', new Date(2026, 2, 4))).toBe('2026-03-04');
    expect(toEditorInput('date', 'garbage')).toBe('garbage');
  });
});

describe('validateValue', () => {
  const row: Row = { id: '1' };

  it('reports required using the best label', () => {
    expect(validateValue({ field: 'qty', required: true }, '', row)).toBe('qty is required');
    expect(validateValue({ field: 'qty', required: true, headerText: 'Qty' }, null, row)).toBe(
      'Qty is required'
    );
    expect(
      validateValue(
        { field: 'qty', required: true, headerText: 'Qty', headerLabel: 'Quantity' },
        undefined,
        row
      )
    ).toBe('Quantity is required');
    expect(validateValue({ field: 'qty', required: true, headerText: 5 }, '  ', row)).toBe(
      'qty is required'
    );
  });

  it('allows empty values when not required', () => {
    expect(validateValue({ field: 'qty', type: 'number' }, null, row)).toBeUndefined();
  });

  it('checks the value type', () => {
    expect(validateValue({ field: 'qty', type: 'number' }, 'abc', row)).toBe('Enter a number');
    expect(validateValue({ field: 'qty', type: 'number' }, 4, row)).toBeUndefined();
    expect(validateValue({ field: 'b', type: 'boolean' }, 'maybe', row)).toBe('Enter yes or no');
    expect(validateValue({ field: 'b', type: 'boolean' }, true, row)).toBeUndefined();
    expect(validateValue({ field: 'd', type: 'date' }, 'nope', row)).toBe('Enter a valid date');
    expect(validateValue({ field: 'd', type: 'date' }, '2026-03-04', row)).toBeUndefined();
    expect(validateValue({ field: 'd', type: 'date' }, new Date(), row)).toBeUndefined();
  });

  it('uses custom messages and falls back to defaults for missing ones', () => {
    const messages = { required: (c: string) => `need ${c}`, enterNumber: 'num?' };
    expect(validateValue({ field: 'q', required: true }, '', row, messages)).toBe('need q');
    expect(validateValue({ field: 'q', type: 'number' }, 'x', row, messages)).toBe('num?');
    expect(validateValue({ field: 'd', type: 'date' }, 'x', row, messages)).toBe(
      'Enter a valid date'
    );
    expect(validateValue({ field: 'b', type: 'boolean' }, 'x', row, messages)).toBe(
      'Enter yes or no'
    );
    expect(
      validateValue({ field: 'd', type: 'date' }, 'x', row, { ...messages, enterDate: 'bad date' })
    ).toBe('bad date');
    expect(
      validateValue({ field: 'b', type: 'boolean' }, 'x', row, { ...messages, enterBoolean: 'y/n' })
    ).toBe('y/n');
  });

  it('runs the custom validator last and maps null to undefined', () => {
    const validate = jest.fn((v: unknown) => (v === 3 ? 'no threes' : null));
    expect(validateValue({ field: 'q', validate }, 3, row)).toBe('no threes');
    expect(validateValue({ field: 'q', validate }, 4, row)).toBeUndefined();
    expect(validate).toHaveBeenCalledWith(3, row);
  });
});

describe('applyDraft', () => {
  const row: Row = { id: '1', name: 'a', qty: 1 };

  it('writes draft fields without mutating the row', () => {
    const next = applyDraft([{ field: 'name' }, { field: 'qty' }], row, { name: 'b' });
    expect(next).toEqual({ id: '1', name: 'b', qty: 1 });
    expect(row.name).toBe('a');
  });

  it('honours valueSetter and writes extra fields', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'qty', valueSetter: (r, v) => ({ ...r, qty: Number(v) * 2, name: 'set' }) },
    ];
    expect(applyDraft(cols, row, { qty: 4, extra: 'x' })).toEqual({
      id: '1',
      name: 'set',
      qty: 8,
      extra: 'x',
    });
  });

  it('returns the same row for an empty draft', () => {
    expect(applyDraft([{ field: 'name' }], row, {})).toBe(row);
  });
});

describe('validateDraft', () => {
  const cols: GridColumn<Row>[] = [
    { field: 'name', required: true },
    { field: 'qty', type: 'number', validate: (v, r) => (v === 5 && r.name === 'x' ? 'five' : null) },
  ];

  it('collects errors per field', () => {
    expect(validateDraft(cols, { name: '', qty: 'abc' }, { id: '1' })).toEqual({
      name: 'name is required',
      qty: 'Enter a number',
    });
  });

  it('validates against the row with the draft applied', () => {
    expect(validateDraft(cols, { name: 'x', qty: 5 }, { id: '1' })).toEqual({ qty: 'five' });
  });

  it('skips fields that are not in the draft and returns {} when valid', () => {
    expect(validateDraft(cols, { qty: 1 }, { id: '1' })).toEqual({});
  });

  it('passes custom messages along', () => {
    const messages = { required: () => 'req', enterNumber: 'num' };
    expect(validateDraft(cols, { name: '' }, { id: '1' }, messages)).toEqual({ name: 'req' });
  });
});

describe('changedFields', () => {
  const cols: GridColumn<Row>[] = [
    { field: 'name' },
    { field: 'qty', valueGetter: (r) => (r.qty as number) * 10 },
  ];
  const row: Row = { id: '1', name: 'a', qty: 2, extra: 'e' };

  it('returns only differing columns, comparing with Object.is', () => {
    expect(changedFields(cols, row, { name: 'a', qty: 20 })).toEqual({});
    expect(changedFields(cols, row, { name: 'b', qty: 21 })).toEqual({ name: 'b', qty: 21 });
    expect(changedFields([{ field: 'qty' }], { id: '1', qty: Number.NaN }, { qty: Number.NaN })).toEqual(
      {}
    );
  });

  it('compares extra fields against the raw row', () => {
    expect(changedFields(cols, row, { extra: 'e' })).toEqual({});
    expect(changedFields(cols, row, { extra: 'f', other: 1 })).toEqual({ extra: 'f', other: 1 });
  });
});
