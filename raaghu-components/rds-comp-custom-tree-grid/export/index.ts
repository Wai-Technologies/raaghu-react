/**
 * Excel / PDF / CSV export (Syncfusion `excelExport` / `pdfExport` / `csvExport`).
 *
 * Loaded on demand by the grid (`ref.exportToExcel()`), and the heavy libraries are imported
 * lazily here too — `exceljs` and `jspdf` never reach the main bundle.
 * Exports what the user sees: column order, visibility, filter, sort, tree indent, group rows.
 */
import { excelNumFmt, formatAggregate, getGridFormatLocale } from '../core/format';
import { formatCellValue, getCellValue } from '../core/values';
import type { GridColumn, GridRowData } from '../core/types';

export interface ExportColumn<T extends GridRowData> {
  column: GridColumn<T>;
  label: string;
  width: number;
}

export type ExportRow<T extends GridRowData> =
  | { kind: 'data'; row: T; depth: number }
  | { kind: 'group'; label: string; depth: number; aggregates: Record<string, unknown> };

export interface ExportSnapshot<T extends GridRowData> {
  columns: ExportColumn<T>[];
  rows: ExportRow<T>[];
  /** Pinned-left column count (Excel freeze panes). */
  frozenColumns: number;
  /** Field that carries the tree indent. */
  treeField?: string;
  footer?: Record<string, unknown>;
}

export interface ExportOptions {
  fileName?: string;
  /** Title line above the table (PDF) / sheet name (Excel). */
  title?: string;
  /**
   * `view` (default): every visible row (all pages, current expansion);
   * `page`: current page; `all`: every filtered row, fully expanded; `selected`: selected rows.
   */
  scope?: 'view' | 'page' | 'all' | 'selected';
  includeFooter?: boolean;
  /** PDF only (default: landscape when the table is wider than ~800px). */
  orientation?: 'portrait' | 'landscape';
  /** Return the file instead of downloading it (tests, uploads). */
  download?: boolean;
}

type Cell = string | number | boolean | Date | null;

/**
 * Excel stores dates without a time zone and exceljs converts with UTC, so a local-midnight
 * Date would show as the previous day east of UTC (e.g. India). Write the local wall-clock time.
 */
export const toExcelDate = (d: Date): Date =>
  new Date(
    Date.UTC(
      d.getFullYear(),
      d.getMonth(),
      d.getDate(),
      d.getHours(),
      d.getMinutes(),
      d.getSeconds(),
      d.getMilliseconds()
    )
  );

function excelValue<T extends GridRowData>(col: GridColumn<T>, row: T): Cell {
  const v = col.exportValue ? col.exportValue(row) : getCellValue(col, row);
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return toExcelDate(v);
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  if (col.exportValue) return String(v);
  return col.format ? col.format(v, row) : String(v);
}

function textValue<T extends GridRowData>(col: GridColumn<T>, row: T): string {
  if (col.exportValue) {
    const v = col.exportValue(row);
    if (v === null || v === undefined) return '';
    return v instanceof Date ? v.toLocaleDateString(getGridFormatLocale()) : String(v);
  }
  return formatCellValue(col, getCellValue(col, row), row);
}

/**
 * CSV formula injection: a text cell starting with = + - @ (or tab / CR) runs as a formula when
 * the file is opened in Excel or Sheets. Prefix such text with an apostrophe (OWASP guidance).
 * Real numbers are never prefixed, so negative numbers still import as numbers.
 */
export function neutralizeFormula(text: string): string {
  return /^\s*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

/** Excel sheet names: max 31 characters, none of * ? : \ / [ ], no leading/trailing quote. */
export function toSheetName(title: string | undefined): string {
  const name = (title ?? '')
    .replace(/[*?:\\/[\]]/g, '-')
    .replace(/^'+|'+$/g, '')
    .trim()
    .slice(0, 31);
  if (!name) return 'Sheet1';
  return name.toLowerCase() === 'history' ? 'History 1' : name;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ------------------------------------------------------------------ CSV
export function toCsv<T extends GridRowData>(
  snap: ExportSnapshot<T>,
  options: ExportOptions = {}
): string {
  const esc = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  // Text from data or headers is neutralized; computed numbers (aggregates) are not.
  const text = (s: string) => esc(neutralizeFormula(s));
  const lines = [snap.columns.map((c) => text(c.label)).join(',')];
  for (const r of snap.rows) {
    if (r.kind === 'group') {
      lines.push(
        [
          text(r.label),
          ...snap.columns
            .slice(1)
            .map((c) => esc(formatAggregate(c.column, r.aggregates[c.column.field]))),
        ].join(',')
      );
      continue;
    }
    lines.push(
      snap.columns
        .map((c) => {
          const raw = c.column.exportValue
            ? c.column.exportValue(r.row)
            : getCellValue(c.column, r.row);
          let cell = textValue(c.column, r.row);
          if (typeof raw !== 'number') cell = neutralizeFormula(cell);
          if (c.column.field === snap.treeField && r.depth) cell = `${'  '.repeat(r.depth)}${cell}`;
          return esc(cell);
        })
        .join(',')
    );
  }
  if (options.includeFooter !== false && snap.footer) {
    lines.push(
      snap.columns
        .map((c) =>
          esc(
            formatAggregate(
              c.column,
              snap.footer![c.column.field],
              c.column.footerAggregate ?? c.column.aggregate
            )
          )
        )
        .join(',')
    );
  }
  return lines.join('\r\n');
}

export async function exportToCsv<T extends GridRowData>(
  snap: ExportSnapshot<T>,
  options: ExportOptions = {}
) {
  // BOM so Excel opens UTF-8 correctly.
  const blob = new Blob(['﻿', toCsv(snap, options)], { type: 'text/csv;charset=utf-8' });
  if (options.download !== false) downloadBlob(blob, options.fileName ?? 'export.csv');
  return blob;
}

// ------------------------------------------------------------------ Excel
export async function exportToExcel<T extends GridRowData>(
  snap: ExportSnapshot<T>,
  options: ExportOptions = {}
) {
  const mod = await import('exceljs');
  const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(toSheetName(options.title), {
    views: [{ state: 'frozen', xSplit: snap.frozenColumns, ySplit: 1 }],
  });
  ws.columns = snap.columns.map((c) => ({
    header: c.label,
    key: c.column.field,
    width: Math.max(6, Math.round(c.width / 7)),
  }));
  const header = ws.getRow(1);
  header.font = { bold: true };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F0ED' } };
  header.alignment = { vertical: 'middle' };

  for (const r of snap.rows) {
    if (r.kind === 'group') {
      const values = snap.columns.map((c, i) =>
        i === 0 ? r.label : ((r.aggregates[c.column.field] as Cell) ?? null)
      );
      const row = ws.addRow(values);
      row.font = { bold: true };
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
      row.getCell(1).alignment = { indent: r.depth };
      continue;
    }
    const row = ws.addRow(snap.columns.map((c) => excelValue(c.column, r.row)));
    if (snap.treeField) {
      const idx = snap.columns.findIndex((c) => c.column.field === snap.treeField);
      if (idx >= 0 && r.depth) row.getCell(idx + 1).alignment = { indent: Math.min(15, r.depth) };
    }
    snap.columns.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      if (c.column.textAlign === 'right' || c.column.textAlign === 'center') {
        cell.alignment = { ...cell.alignment, horizontal: c.column.textAlign };
      }
      // Keep numbers numeric; show them with the column's format (currency / percent / N2).
      const fmt =
        typeof cell.value === 'number' || cell.value instanceof Date
          ? excelNumFmt(c.column)
          : undefined;
      if (fmt) cell.numFmt = fmt;
    });
  }
  if (options.includeFooter !== false && snap.footer) {
    const row = ws.addRow(snap.columns.map((c) => (snap.footer![c.column.field] as Cell) ?? null));
    row.font = { bold: true };
    row.border = { top: { style: 'thin' } };
  }
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: snap.columns.length } };

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  if (options.download !== false) downloadBlob(blob, options.fileName ?? 'export.xlsx');
  return blob;
}

// ------------------------------------------------------------------ PDF
export async function exportToPdf<T extends GridRowData>(
  snap: ExportSnapshot<T>,
  options: ExportOptions = {}
) {
  const [{ jsPDF }, autoTableMod] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const autoTable =
    (autoTableMod as unknown as { autoTable?: (...a: unknown[]) => void }).autoTable ??
    (autoTableMod as unknown as { default: (...a: unknown[]) => void }).default;
  const totalWidth = snap.columns.reduce((s, c) => s + c.width, 0);
  const orientation = options.orientation ?? (totalWidth > 800 ? 'landscape' : 'portrait');
  const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' });
  let startY = 40;
  if (options.title) {
    doc.setFontSize(13);
    doc.text(options.title, 40, 32);
    startY = 46;
  }
  const treeIdx = snap.columns.findIndex((c) => c.column.field === snap.treeField);
  const depths: number[] = [];
  const groupRows = new Set<number>();
  const body = snap.rows.map((r, i) => {
    depths.push(r.depth);
    if (r.kind === 'group') {
      groupRows.add(i);
      return snap.columns.map((c, ci) =>
        ci === 0 ? r.label : formatAggregate(c.column, r.aggregates[c.column.field])
      );
    }
    return snap.columns.map((c) => textValue(c.column, r.row));
  });
  const foot =
    options.includeFooter !== false && snap.footer
      ? [
          snap.columns.map((c) =>
            formatAggregate(
              c.column,
              snap.footer![c.column.field],
              c.column.footerAggregate ?? c.column.aggregate
            )
          ),
        ]
      : undefined;

  autoTable(doc, {
    startY,
    head: [snap.columns.map((c) => c.label)],
    body,
    foot,
    styles: { fontSize: 7.5, cellPadding: 3, overflow: 'linebreak' },
    headStyles: { fillColor: [242, 240, 237], textColor: [24, 28, 50], fontStyle: 'bold' },
    footStyles: { fillColor: [249, 250, 251], textColor: [24, 28, 50], fontStyle: 'bold' },
    columnStyles: Object.fromEntries(
      snap.columns.map((c, i) => [i, { halign: c.column.textAlign ?? 'left' }])
    ),
    didParseCell: (data: {
      section: string;
      row: { index: number };
      column: { index: number };
      cell: { styles: { cellPadding: unknown; fontStyle: string; fillColor: unknown } };
    }) => {
      if (data.section !== 'body') return;
      if (groupRows.has(data.row.index)) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [249, 250, 251];
      }
      if (data.column.index === (treeIdx >= 0 ? treeIdx : 0) && depths[data.row.index]) {
        data.cell.styles.cellPadding = {
          top: 3,
          bottom: 3,
          right: 3,
          left: 3 + depths[data.row.index] * 8,
        };
      }
    },
    didDrawPage: () => {
      const pages = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.text(
        `Page ${pages}`,
        doc.internal.pageSize.getWidth() - 60,
        doc.internal.pageSize.getHeight() - 16
      );
    },
  });
  const blob = doc.output('blob');
  if (options.download !== false) downloadBlob(blob, options.fileName ?? 'export.pdf');
  return blob;
}

// ------------------------------------------------------------------ Print
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Print-ready HTML for a snapshot: every row (not only the virtualized window). */
export function toPrintHtml<T extends GridRowData>(
  snap: ExportSnapshot<T>,
  options: ExportOptions & { rtl?: boolean } = {}
): string {
  const align = (c: ExportColumn<T>) =>
    c.column.textAlign ? ` style="text-align:${c.column.textAlign}"` : '';
  const head = snap.columns.map((c) => `<th${align(c)}>${escapeHtml(c.label)}</th>`).join('');
  const body = snap.rows
    .map((r) => {
      if (r.kind === 'group') {
        const cells = snap.columns
          .map((c, i) =>
            i === 0
              ? `<td style="padding-inline-start:${6 + r.depth * 14}px">${escapeHtml(r.label)}</td>`
              : `<td${align(c)}>${escapeHtml(formatAggregate(c.column, r.aggregates[c.column.field]))}</td>`
          )
          .join('');
        return `<tr class="group">${cells}</tr>`;
      }
      const cells = snap.columns
        .map((c) => {
          const text = escapeHtml(textValue(c.column, r.row));
          const indent =
            c.column.field === snap.treeField && r.depth
              ? ` style="padding-inline-start:${6 + r.depth * 14}px"`
              : align(c);
          return `<td${indent}>${text}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  const foot =
    options.includeFooter !== false && snap.footer
      ? `<tfoot><tr>${snap.columns.map((c) => `<td${align(c)}>${escapeHtml(formatAggregate(c.column, snap.footer![c.column.field], c.column.footerAggregate ?? c.column.aggregate))}</td>`).join('')}</tr></tfoot>`
      : '';
  const title = options.title ? `<h1>${escapeHtml(options.title)}</h1>` : '';
  return `<!doctype html><html${options.rtl ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><title>${escapeHtml(options.title ?? 'Print')}</title>
<style>
  @page { size: ${options.orientation ?? (snap.columns.reduce((s, c) => s + c.width, 0) > 800 ? 'landscape' : 'portrait')}; margin: 12mm; }
  body { font: 11px system-ui, sans-serif; color: #111; }
  h1 { font-size: 15px; margin: 0 0 8px; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #ccc; padding: 3px 6px; text-align: start; vertical-align: top; }
  thead th { background: #f2f0ed; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  tr.group td, tfoot td { font-weight: 600; background: #f9fafb; }
</style></head><body>${title}<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${foot}</table></body></html>`;
}

/** Print (Syncfusion `print()`): renders all rows in a hidden frame and opens the print dialog. */
export async function printGrid<T extends GridRowData>(
  snap: ExportSnapshot<T>,
  options: ExportOptions & { rtl?: boolean } = {}
): Promise<void> {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0;';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(toPrintHtml(snap, options));
  doc.close();
  await new Promise((r) => setTimeout(r, 50));
  frame.contentWindow?.focus();
  frame.contentWindow?.print();
  setTimeout(() => frame.remove(), 1000);
}
