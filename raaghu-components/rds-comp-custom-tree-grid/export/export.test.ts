import { setGridFormatLocale } from '../core/format';
import { neutralizeFormula, toCsv, toExcelDate, toPrintHtml, toSheetName } from './index';
import type { ExportColumn, ExportSnapshot } from './index';

interface Row {
  name?: string;
  qty?: number;
  when?: Date;
}

beforeEach(() => setGridFormatLocale('en-US'));
afterAll(() => setGridFormatLocale(undefined));

const columns: ExportColumn<Row>[] = [
  { column: { field: 'name' }, label: 'Name', width: 100 },
  { column: { field: 'qty', aggregate: 'sum', footerAggregate: 'sum' }, label: 'Qty', width: 50 },
];

const snapshot = (overrides: Partial<ExportSnapshot<Row>> = {}): ExportSnapshot<Row> => ({
  columns,
  rows: [],
  frozenColumns: 0,
  treeField: 'name',
  ...overrides,
});

describe('neutralizeFormula', () => {
  it('prefixes text that would run as a formula', () => {
    for (const t of ['=1+1', '+1', '-1', '@x', '\tx', '\rx', '  =1']) {
      expect(neutralizeFormula(t)).toBe(`'${t}`);
    }
  });

  it('leaves normal text alone', () => {
    expect(neutralizeFormula('hello')).toBe('hello');
    expect(neutralizeFormula('a=b')).toBe('a=b');
    expect(neutralizeFormula('')).toBe('');
  });
});

describe('toSheetName', () => {
  it('defaults to Sheet1 for empty names', () => {
    expect(toSheetName(undefined)).toBe('Sheet1');
    expect(toSheetName('')).toBe('Sheet1');
    expect(toSheetName("'' ")).toBe('Sheet1');
  });

  it('replaces forbidden characters, trims quotes and limits to 31 characters', () => {
    expect(toSheetName('a/b\\c*d?e:f[g]h')).toBe('a-b-c-d-e-f-g-h');
    expect(toSheetName("'Report'")).toBe('Report');
    expect(toSheetName('x'.repeat(40))).toHaveLength(31);
  });

  it('avoids the reserved History name', () => {
    expect(toSheetName('history')).toBe('History 1');
    expect(toSheetName('HISTORY')).toBe('History 1');
    expect(toSheetName('History log')).toBe('History log');
  });
});

describe('toExcelDate', () => {
  it('keeps the local wall clock time as UTC', () => {
    const d = new Date(2026, 2, 4, 5, 6, 7, 8);
    const out = toExcelDate(d);
    expect([
      out.getUTCFullYear(),
      out.getUTCMonth(),
      out.getUTCDate(),
      out.getUTCHours(),
      out.getUTCMinutes(),
      out.getUTCSeconds(),
      out.getUTCMilliseconds(),
    ]).toEqual([2026, 2, 4, 5, 6, 7, 8]);
  });
});

describe('toCsv', () => {
  it('writes only the header for no rows', () => {
    expect(toCsv(snapshot({ footer: undefined }))).toBe('Name,Qty');
  });

  it('writes data, indented tree text, group rows and a footer', () => {
    const csv = toCsv(
      snapshot({
        rows: [
          { kind: 'data', row: { name: 'a', qty: 1 }, depth: 0 },
          { kind: 'data', row: { name: 'b,c', qty: -2 }, depth: 1 },
          { kind: 'group', label: 'G', depth: 0, aggregates: { qty: 6 } },
        ],
        footer: { qty: 15 },
      })
    );
    expect(csv.split('\r\n')).toEqual(['Name,Qty', 'a,1', '"  b,c",-2', 'G,6', ',15']);
  });

  it('can leave the footer out', () => {
    const csv = toCsv(
      snapshot({ rows: [{ kind: 'data', row: { name: 'a', qty: 1 }, depth: 0 }], footer: { qty: 1 } }),
      { includeFooter: false }
    );
    expect(csv.split('\r\n')).toEqual(['Name,Qty', 'a,1']);
  });

  it('quotes cells with quotes, commas and line breaks', () => {
    const csv = toCsv(
      snapshot({
        rows: [
          { kind: 'data', row: { name: 'say "hi"', qty: 1 }, depth: 0 },
          { kind: 'data', row: { name: 'two\nlines', qty: 2 }, depth: 0 },
        ],
      })
    );
    expect(csv).toBe('Name,Qty\r\n"say ""hi""",1\r\n"two\nlines",2');
  });

  it('neutralizes formulas in text and headers but not in numbers', () => {
    const csv = toCsv(
      snapshot({
        columns: [
          { column: { field: 'name' }, label: '=Name', width: 100 },
          { column: { field: 'qty' }, label: 'Qty', width: 50 },
        ],
        rows: [
          { kind: 'data', row: { name: '=SUM(1)', qty: -5 }, depth: 0 },
          { kind: 'group', label: '@grp', depth: 0, aggregates: {} },
        ],
      })
    );
    expect(csv.split('\r\n')).toEqual(["'=Name,Qty", "'=SUM(1),-5", "'@grp,"]);
  });

  it('uses exportValue and column formats', () => {
    const when = new Date(2026, 2, 4);
    const csv = toCsv({
      columns: [
        {
          column: { field: 'name', exportValue: (r: Row) => `x-${String(r.name)}` },
          label: 'Name',
          width: 100,
        },
        { column: { field: 'qty', numberFormat: 'N2' }, label: 'Qty', width: 50 },
        { column: { field: 'when', exportValue: (r: Row) => r.when }, label: 'When', width: 50 },
        { column: { field: 'gone', exportValue: () => null }, label: 'Gone', width: 50 },
      ],
      rows: [{ kind: 'data', row: { name: 'a', qty: 1234.5, when }, depth: 0 }],
      frozenColumns: 0,
    });
    expect(csv.split('\r\n')[1]).toBe(`x-a,"1,234.50",${when.toLocaleDateString('en-US')},`);
  });

  it('formats group and footer aggregates with the column number format', () => {
    const cols: ExportColumn<Row>[] = [
      { column: { field: 'name' }, label: 'Name', width: 100 },
      {
        column: { field: 'qty', numberFormat: 'N1', aggregate: 'sum' },
        label: 'Qty',
        width: 50,
      },
    ];
    const csv = toCsv({
      columns: cols,
      rows: [{ kind: 'group', label: 'G', depth: 0, aggregates: { qty: 2.55 } }],
      frozenColumns: 0,
      footer: { qty: 3 },
    });
    expect(csv.split('\r\n')).toEqual(['Name,Qty', 'G,2.6', ',3.0']);
  });
});

describe('toPrintHtml', () => {
  it('renders a table with escaped text, group rows and a footer', () => {
    const html = toPrintHtml(
      snapshot({
        columns: [
          { column: { field: 'name' }, label: 'N<ame>', width: 100 },
          { column: { field: 'qty', textAlign: 'right', aggregate: 'sum', footerAggregate: 'sum' }, label: 'Qty', width: 50 },
        ],
        rows: [
          { kind: 'data', row: { name: 'a & "b"', qty: 1 }, depth: 0 },
          { kind: 'data', row: { name: 'child', qty: 2 }, depth: 2 },
          { kind: 'group', label: 'Grp <1>', depth: 1, aggregates: { qty: 3 } },
        ],
        footer: { qty: 3 },
      }),
      { title: 'My <Grid>' }
    );
    expect(html).toContain('<th>N&lt;ame&gt;</th>');
    expect(html).toContain('<th style="text-align:right">Qty</th>');
    expect(html).toContain('<td>a &amp; &quot;b&quot;</td>');
    expect(html).toContain('<td style="padding-inline-start:34px">child</td>');
    expect(html).toContain('<tr class="group"><td style="padding-inline-start:20px">Grp &lt;1&gt;</td><td style="text-align:right">3</td></tr>');
    expect(html).toContain('<tfoot><tr><td></td><td style="text-align:right">3</td></tr></tfoot>');
    expect(html).toContain('<h1>My &lt;Grid&gt;</h1>');
    expect(html).toContain('<title>My &lt;Grid&gt;</title>');
    expect(html).toContain('size: portrait');
    expect(html).not.toContain(' dir="rtl"');
  });

  it('picks landscape for wide tables and honours orientation and rtl', () => {
    const wide = snapshot({
      columns: [{ column: { field: 'name' }, label: 'Name', width: 900 }],
    });
    expect(toPrintHtml(wide)).toContain('size: landscape');
    expect(toPrintHtml(wide, { orientation: 'portrait' })).toContain('size: portrait');
    expect(toPrintHtml(wide, { rtl: true })).toContain('<html dir="rtl">');
    expect(toPrintHtml(wide)).toContain('<title>Print</title>');
    expect(toPrintHtml(wide)).not.toContain('<h1>');
  });

  it('omits the footer when asked or when there is none', () => {
    const withFooter = snapshot({ footer: { qty: 1 } });
    expect(toPrintHtml(withFooter, { includeFooter: false })).not.toContain('<tfoot>');
    expect(toPrintHtml(snapshot())).not.toContain('<tfoot>');
  });
});
