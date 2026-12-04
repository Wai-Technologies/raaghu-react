/**
 * Editing state machine for all four modes (Syncfusion `editSettings.mode`):
 * - row:    whole row editable; Enter / clicking another row saves, Escape cancels.
 * - cell:   one cell; Enter / Tab / blur saves.
 * - batch:  cell edits, new rows and deletes stay pending until `saveBatch()` / `cancelBatch()`.
 * - dialog: MUI form.
 * New rows (`addRow`) are edited inline at their position (Syncfusion `newRowPosition`:
 * top / bottom / above / below / child) in row, cell and batch modes, and in the dialog otherwise.
 *
 * The grid never mutates `data`. Saves are reported through `onRowSave` / `onBatchSave` /
 * `onRowDelete` and the consumer updates its data (the grid keeps expansion & selection by key).
 * Returning `false` (or a promise resolving to `false` / rejecting) keeps the editor open.
 * A new row being edited lives in the grid, so replacing `data` meanwhile does not lose it.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  applyDraft,
  changedFields,
  isColumnEditable,
  parseDraft,
  validateDraft,
  type ValidationMessages,
} from '../../core/edit';
import { getCellValue } from '../../core/values';
import type { EditingFeature } from '../../features';
import type { GridColumn, GridRowData, RowKey } from '../../core/types';

export const NEW_ROW_KEY = '\u0000new';
const NEW_KEY_PREFIX = '\u0000new:';
export const isNewRowKey = (key: RowKey) => key === NEW_ROW_KEY || key.startsWith(NEW_KEY_PREFIX);

export type NewRowPosition = 'top' | 'bottom' | 'above' | 'below' | 'child';

/** Where a new row goes: the event values plus the anchor used to draw it. */
export interface NewRowPlacement {
  position: NewRowPosition;
  /** Row the position is relative to (above / below / child), else null. */
  targetKey: RowKey | null;
  parentKey: RowKey | null;
  /** Index among the parent's children. */
  index: number;
}

export interface AddRowOptions {
  /** Default `top` (Syncfusion default). `above` / `below` / `child` use `targetKey`. */
  position?: NewRowPosition;
  targetKey?: RowKey | null;
  /** Shortcut: add as the last child of this row. */
  parentKey?: RowKey | null;
  /** Force the dialog form even in row / cell / batch mode. */
  dialog?: boolean;
}

export interface EditSession<T extends GridRowData> {
  /** Unique per opened session, so an async save can only close the session it belongs to. */
  id: number;
  rowKey: RowKey;
  /** Edited field in cell/batch mode; null = whole row (row/dialog/new rows). */
  field: string | null;
  /** Field to focus first (the double-clicked cell in row mode). */
  focusField: string | null;
  isNew: boolean;
  parentKey: RowKey | null;
  placement: NewRowPlacement | null;
  row: T;
  draft: Record<string, unknown>;
  errors: Record<string, string>;
  saving: boolean;
  dialog: boolean;
}

export interface PendingNewRow {
  key: RowKey;
  row: GridRowData;
  placement: NewRowPlacement;
}

export interface BatchState {
  changes: ReadonlyMap<RowKey, Readonly<Record<string, unknown>>>;
  deleted: ReadonlySet<RowKey>;
  added: readonly PendingNewRow[];
}

export const EMPTY_BATCH: BatchState = { changes: new Map(), deleted: new Set(), added: [] };

export interface RowSaveArgs<T extends GridRowData> {
  row: T;
  rowKey: RowKey;
  /** `row` with the changes applied (via `valueSetter` where defined). */
  newRow: T;
  changes: Record<string, unknown>;
  isNew: boolean;
  /** New rows: parent (null = root) and index among its children. */
  parentKey: RowKey | null;
  index?: number;
  position?: NewRowPosition;
}

export interface BatchSaveArgs<T extends GridRowData> {
  changed: Array<Omit<RowSaveArgs<T>, 'isNew' | 'parentKey' | 'index' | 'position'>>;
  deleted: Array<{ row: T; rowKey: RowKey }>;
  /** New rows (temporary keys) with their parent and index. */
  added: Array<{ row: T; tempKey: RowKey; parentKey: RowKey | null; index: number }>;
}

export interface EditEvents<T extends GridRowData> {
  /** Return false to block (Syncfusion `actionBegin` requestType `beginEdit` / `add`, `cellEdit`). */
  onEditStart?: (args: {
    row: T;
    rowKey: RowKey;
    field: string | null;
    isNew: boolean;
  }) => boolean | void;
  /** Syncfusion `actionBegin` / `actionComplete` requestType `save`. */
  onRowSave?: (args: RowSaveArgs<T>) => void | boolean | Promise<void | boolean>;
  onEditCancel?: (args: { row: T; rowKey: RowKey; isNew: boolean }) => void;
  /** Syncfusion requestType `delete`. */
  onRowDelete?: (args: {
    rows: T[];
    rowKeys: RowKey[];
  }) => void | boolean | Promise<void | boolean>;
  /** Syncfusion `beforeBatchSave` / `batchSave`. */
  onBatchSave?: (args: BatchSaveArgs<T>) => void | boolean | Promise<void | boolean>;
  /** A save / delete / batch-save / paste callback threw or rejected. */
  onError?: (args: GridErrorArgs) => void;
}

/** Failure of an async consumer callback (reported through the grid's `onError`). */
export interface GridErrorArgs {
  action: 'save' | 'delete' | 'batchSave' | 'paste' | 'loadChildren' | 'loadMore';
  error: unknown;
  rowKeys?: RowKey[];
}

export interface PasteEntry {
  rowKey: RowKey;
  field: string;
  /** Raw clipboard text. */
  value: string;
}

export interface EditActions {
  startEdit: (rowKey: RowKey, field?: string | null) => void;
  setValue: (field: string, value: unknown) => void;
  commit: () => void;
  /** Cell/batch modes: save, then edit the next (+1) / previous (-1) editable cell. */
  commitAndMove: (direction: 1 | -1) => void;
  cancel: () => void;
  startAdd: (defaults?: Record<string, unknown>, options?: AddRowOptions | RowKey | null) => void;
  deleteRows: (rowKeys: readonly RowKey[]) => void;
  saveBatch: () => Promise<boolean>;
  cancelBatch: () => void;
  /** Paste cell values (Ctrl+V): batch mode → pending changes; other modes → `onRowSave` per row. */
  pasteValues: (entries: readonly PasteEntry[]) => Promise<number>;
}

export interface UseEditingOptions<T extends GridRowData> {
  feature: EditingFeature | undefined;
  /** Columns in display order (visible). */
  getColumns: () => readonly GridColumn<T>[];
  getRow: (key: RowKey) => T | undefined;
  events: () => EditEvents<T>;
  /** Turn a position into parent / index for the event and drawing. */
  resolvePlacement: (position: NewRowPosition, targetKey: RowKey | null) => NewRowPlacement | null;
  /** Next/previous editable cell after `commitAndMove` (grid does the geometry). */
  moveFrom: (rowKey: RowKey, field: string, direction: 1 | -1) => void;
  /** Called when an edit session ends (return focus to the grid). */
  onSessionEnd: () => void;
  messages?: ValidationMessages;
}

function isThenable(v: unknown): v is PromiseLike<unknown> {
  return typeof (v as PromiseLike<unknown> | null)?.then === 'function';
}

/** Run a consumer callback that may return false / a promise; resolves to success. */
async function runResult(
  result: unknown
): Promise<{ ok: boolean; error?: string; cause?: unknown }> {
  try {
    const r = isThenable(result) ? await result : result;
    return { ok: r !== false };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err ?? 'Save failed'),
      cause: err,
    };
  }
}

let newKeySeq = 0;
let sessionSeq = 0;

export function useEditing<T extends GridRowData>(opts: UseEditingOptions<T>) {
  const [session, setSession] = useState<EditSession<T> | null>(null);
  const [batch, setBatch] = useState<BatchState>(EMPTY_BATCH);
  const [confirm, setConfirm] = useState<{ rowKeys: RowKey[]; rows: T[] } | null>(null);

  const optsRef = useRef(opts);
  optsRef.current = opts;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const batchRef = useRef(batch);
  batchRef.current = batch;

  const end = useCallback(() => {
    sessionRef.current = null;
    setSession(null);
    optsRef.current.onSessionEnd();
  }, []);

  /** Validate + save the open session. Resolves true when it closed. */
  const commitOnce = useCallback(async (): Promise<boolean> => {
    const s = sessionRef.current;
    const O = optsRef.current;
    if (!s || !O.feature) return true;
    if (s.saving) return false;
    const columns = O.getColumns();
    const parsed = parseDraft(columns, s.row, s.draft);
    const errors = validateDraft(columns, parsed, s.row, O.messages);
    if (Object.keys(errors).length) {
      setSession({ ...s, errors });
      return false;
    }

    if (O.feature.mode === 'batch' && s.isNew && s.placement) {
      // Pending new row: saved with the batch.
      const pending: PendingNewRow = {
        key: `${NEW_KEY_PREFIX}${++newKeySeq}`,
        row: applyDraft(columns, s.row, parsed),
        placement: s.placement,
      };
      setBatch((prev) => ({ ...prev, added: [...prev.added, pending] }));
      end();
      return true;
    }

    if (O.feature.mode === 'batch' && !s.isNew) {
      if (s.rowKey.startsWith(NEW_KEY_PREFIX)) {
        // Editing a pending new row again.
        setBatch((prev) => ({
          ...prev,
          added: prev.added.map((a) =>
            a.key === s.rowKey ? { ...a, row: applyDraft(columns, a.row as T, parsed) } : a
          ),
        }));
        end();
        return true;
      }
      // Batch sessions edit one cell (the draft holds only that field). "Back to original" is
      // judged against the *current* row, so a data update that arrived meanwhile counts.
      const current = O.getRow(s.rowKey) ?? s.row;
      setBatch((prev) => {
        const merged = { ...(prev.changes.get(s.rowKey) ?? {}), ...parsed };
        // Drop fields that are back to the current value.
        for (const col of columns) {
          if (col.field in merged && Object.is(getCellValue(col, current), merged[col.field])) {
            delete merged[col.field];
          }
        }
        const changes = new Map(prev.changes);
        if (Object.keys(merged).length) changes.set(s.rowKey, merged);
        else changes.delete(s.rowKey);
        return { ...prev, changes };
      });
      end();
      return true;
    }

    // Changes = what the user edited relative to the row as it was when the editor opened; they
    // are applied to the row as it is *now*, so fields updated meanwhile (a data push) are kept.
    const changes = s.isNew ? parsed : changedFields(columns, s.row, parsed);
    if (!s.isNew && Object.keys(changes).length === 0 && !O.feature.saveUnchanged) {
      end();
      return true;
    }
    const baseRow = s.isNew ? s.row : (O.getRow(s.rowKey) ?? s.row);
    const newRow = applyDraft(columns, baseRow, changes);
    const result = O.events().onRowSave?.({
      row: baseRow,
      rowKey: s.rowKey,
      newRow,
      changes,
      isNew: s.isNew,
      parentKey: s.placement?.parentKey ?? s.parentKey,
      index: s.placement?.index,
      position: s.placement?.position,
    });
    if (isThenable(result)) {
      // Mark saving synchronously: a second commit in the same event (click → commit, then
      // startEdit → commit) must not call onRowSave again.
      const saving = { ...s, saving: true, errors: {} };
      sessionRef.current = saving;
      setSession(saving);
      const { ok, error, cause } = await runResult(result);
      if (!ok) {
        if (cause !== undefined) {
          O.events().onError?.({ action: 'save', error: cause, rowKeys: [s.rowKey] });
        }
        const failed = (cur: EditSession<T> | null) =>
          cur && cur.id === s.id
            ? { ...cur, saving: false, errors: error ? { __form: error } : cur.errors }
            : cur;
        sessionRef.current = failed(sessionRef.current);
        setSession(failed);
        return false;
      }
    } else if (result === false) {
      return false;
    }
    if (sessionRef.current?.id === s.id) end();
    return true;
  }, [end]);

  // One save at a time: callers that commit while a save is running share its result.
  const inFlight = useRef<Promise<boolean> | null>(null);
  const commitAsync = useCallback((): Promise<boolean> => {
    if (inFlight.current) return inFlight.current;
    const p = commitOnce().finally(() => {
      if (inFlight.current === p) inFlight.current = null;
    });
    inFlight.current = p;
    return p;
  }, [commitOnce]);

  const deleting = useRef(new Set<RowKey>());
  const batchSaving = useRef(false);
  const performDelete = useCallback(
    async (rowKeys: RowKey[], rows: T[]) => {
      const O = optsRef.current;
      if (O.feature?.mode === 'batch') {
        const pendingNew = new Set(rowKeys.filter((k) => k.startsWith(NEW_KEY_PREFIX)));
        setBatch((prev) => ({
          ...prev,
          added: prev.added.filter((a) => !pendingNew.has(a.key)),
          deleted: new Set([...prev.deleted, ...rowKeys.filter((k) => !pendingNew.has(k))]),
        }));
        return;
      }
      // The same rows cannot be deleted twice while a delete is running (double Delete key).
      if (rowKeys.some((k) => deleting.current.has(k))) return;
      if (sessionRef.current && rowKeys.includes(sessionRef.current.rowKey)) end();
      for (const k of rowKeys) deleting.current.add(k);
      try {
        const { ok, cause } = await runResult(O.events().onRowDelete?.({ rows, rowKeys }));
        if (!ok && cause !== undefined) {
          O.events().onError?.({ action: 'delete', error: cause, rowKeys });
        }
      } finally {
        for (const k of rowKeys) deleting.current.delete(k);
      }
    },
    [end]
  );

  const openSession = useCallback((rowKey: RowKey, field: string | null | undefined) => {
    const O = optsRef.current;
    const feature = O.feature;
    if (!feature) return;
    const row = O.getRow(rowKey);
    if (!row) return;
    const editable = O.getColumns().filter((c) => isColumnEditable(c, row));
    if (editable.length === 0) return;
    const perCell = feature.mode === 'cell' || feature.mode === 'batch';
    let target: string | null = null;
    if (perCell) {
      target =
        field && editable.some((c) => c.field === field) ? field : field ? null : editable[0].field;
      if (!target) return;
    }
    if (
      O.events().onEditStart?.({
        row,
        rowKey,
        field: perCell ? target : (field ?? null),
        isNew: false,
      }) === false
    ) {
      return;
    }
    const overlay = batchRef.current.changes.get(rowKey);
    const draft: Record<string, unknown> = {};
    for (const col of perCell ? editable.filter((c) => c.field === target) : editable) {
      draft[col.field] =
        overlay && col.field in overlay ? overlay[col.field] : getCellValue(col, row);
    }
    const next: EditSession<T> = {
      id: ++sessionSeq,
      rowKey,
      field: perCell ? target : null,
      focusField: field && editable.some((c) => c.field === field) ? field : editable[0].field,
      isNew: false,
      parentKey: null,
      placement: null,
      row,
      draft,
      errors: {},
      saving: false,
      dialog: feature.mode === 'dialog',
    };
    sessionRef.current = next;
    setSession(next);
  }, []);

  const actions = useMemo<EditActions>(
    () => ({
      startEdit: (rowKey, field) => {
        const cur = sessionRef.current;
        const mode = optsRef.current.feature?.mode;
        if (
          cur &&
          cur.rowKey === rowKey &&
          (mode === 'row' || mode === 'dialog' || cur.field === field || cur.field === null)
        ) {
          return;
        }
        if (!cur) {
          openSession(rowKey, field);
          return;
        }
        void commitAsync().then((ok) => {
          if (ok) openSession(rowKey, field);
        });
      },
      setValue: (field, value) => {
        const s = sessionRef.current;
        if (!s) return;
        const errors = s.errors[field] || s.errors.__form ? { ...s.errors } : s.errors;
        if (errors !== s.errors) {
          delete errors[field];
          delete errors.__form;
        }
        const next = { ...s, draft: { ...s.draft, [field]: value }, errors };
        sessionRef.current = next;
        setSession(next);
      },
      commit: () => {
        void commitAsync();
      },
      commitAndMove: (direction) => {
        const s = sessionRef.current;
        if (!s || !s.field) return;
        const { rowKey, field } = s;
        void commitAsync().then((ok) => {
          if (ok) optsRef.current.moveFrom(rowKey, field, direction);
        });
      },
      cancel: () => {
        const s = sessionRef.current;
        // A save in flight decides the outcome; cancelling now would race with it.
        if (!s || s.saving) return;
        optsRef.current.events().onEditCancel?.({ row: s.row, rowKey: s.rowKey, isNew: s.isNew });
        end();
      },
      startAdd: (defaults = {}, options = null) => {
        const O = optsRef.current;
        if (!O.feature?.allowAdding) return;
        const opt: AddRowOptions =
          options === null || typeof options === 'string' ? { parentKey: options } : options;
        const begin = () => {
          const columns = O.getColumns();
          const base: Record<string, unknown> = {};
          for (const col of columns)
            if (col.defaultValue !== undefined) base[col.field] = col.defaultValue;
          const row = { ...base, ...defaults } as T;
          if (
            O.events().onEditStart?.({ row, rowKey: NEW_ROW_KEY, field: null, isNew: true }) ===
            false
          ) {
            return;
          }
          const placement =
            opt.parentKey != null && !opt.position
              ? O.resolvePlacement('child', opt.parentKey)
              : O.resolvePlacement(opt.position ?? 'top', opt.targetKey ?? null);
          const draft: Record<string, unknown> = {};
          const editable = columns.filter((c) => isColumnEditable(c, row));
          for (const col of editable) {
            draft[col.field] = getCellValue(col, row) ?? null;
          }
          const dialog = Boolean(opt.dialog) || O.feature!.mode === 'dialog' || !placement;
          const next: EditSession<T> = {
            id: ++sessionSeq,
            rowKey: NEW_ROW_KEY,
            field: null,
            // Type straight into the new row: focus its first editable cell.
            focusField: editable[0]?.field ?? null,
            isNew: true,
            parentKey: placement?.parentKey ?? opt.parentKey ?? null,
            placement,
            row,
            draft,
            errors: {},
            saving: false,
            dialog,
          };
          sessionRef.current = next;
          setSession(next);
        };
        if (sessionRef.current) void commitAsync().then((ok) => ok && begin());
        else begin();
      },
      deleteRows: (rowKeys) => {
        const O = optsRef.current;
        if (!O.feature?.allowDeleting || rowKeys.length === 0) return;
        const rows = rowKeys.map((k) => O.getRow(k)).filter((r): r is T => r !== undefined);
        const keys = rowKeys.filter((k) => O.getRow(k) !== undefined);
        if (!keys.length) return;
        if (O.feature.confirmDelete) setConfirm({ rowKeys: keys, rows });
        else void performDelete(keys, rows);
      },
      saveBatch: async () => {
        const O = optsRef.current;
        // A second Update while the first is saving would send (and insert) everything twice.
        if (batchSaving.current) return false;
        if (sessionRef.current && !(await commitAsync())) return false;
        const b = batchRef.current;
        if (b.changes.size === 0 && b.deleted.size === 0 && b.added.length === 0) return true;
        batchSaving.current = true;
        try {
          const columns = O.getColumns();
          const changed: BatchSaveArgs<T>['changed'] = [];
          for (const [rowKey, changes] of b.changes) {
            const row = O.getRow(rowKey);
            if (!row || b.deleted.has(rowKey)) continue;
            changed.push({
              row,
              rowKey,
              changes: { ...changes },
              newRow: applyDraft(columns, row, changes),
            });
          }
          const deleted: BatchSaveArgs<T>['deleted'] = [];
          for (const rowKey of b.deleted) {
            const row = O.getRow(rowKey);
            if (row) deleted.push({ row, rowKey });
          }
          const added: BatchSaveArgs<T>['added'] = b.added.map((a) => ({
            row: a.row as T,
            tempKey: a.key,
            parentKey: a.placement.parentKey,
            index: a.placement.index,
          }));
          const { ok, cause } = await runResult(
            O.events().onBatchSave?.({ changed, deleted, added })
          );
          if (!ok && cause !== undefined)
            O.events().onError?.({ action: 'batchSave', error: cause });
          if (ok) {
            // Clear only what was sent: edits made while saving stay pending.
            const sentAdded = new Set(b.added.map((a) => a.key));
            setBatch((prev) => {
              const changes = new Map(prev.changes);
              for (const [k, v] of b.changes) if (changes.get(k) === v) changes.delete(k);
              return {
                changes,
                deleted: new Set([...prev.deleted].filter((k) => !b.deleted.has(k))),
                added: prev.added.filter((a) => !sentAdded.has(a.key)),
              };
            });
          }
          return ok;
        } finally {
          batchSaving.current = false;
        }
      },
      cancelBatch: () => {
        if (sessionRef.current) {
          sessionRef.current = null;
          setSession(null);
        }
        setBatch(EMPTY_BATCH);
      },
      pasteValues: async (entries) => {
        const O = optsRef.current;
        if (!O.feature || entries.length === 0) return 0;
        const columns = O.getColumns();
        const byRow = new Map<RowKey, Record<string, unknown>>();
        for (const e of entries) {
          const row = O.getRow(e.rowKey);
          const col = columns.find((c) => c.field === e.field);
          if (!row || !col || !isColumnEditable(col, row)) continue;
          const parsed = parseDraft([col], row, { [e.field]: e.value });
          if (Object.keys(validateDraft([col], parsed, row, O.messages)).length) continue; // skip invalid cells
          byRow.set(e.rowKey, { ...(byRow.get(e.rowKey) ?? {}), ...parsed });
        }
        let count = 0;
        if (O.feature.mode === 'batch') {
          setBatch((prev) => {
            const changes = new Map(prev.changes);
            for (const [k, v] of byRow) changes.set(k, { ...(changes.get(k) ?? {}), ...v });
            return { ...prev, changes };
          });
          return [...byRow.values()].reduce((s, v) => s + Object.keys(v).length, 0);
        }
        for (const [rowKey, values] of byRow) {
          const row = O.getRow(rowKey)!;
          const changes = changedFields(columns, row, values);
          if (!Object.keys(changes).length) continue;
          const { ok, cause } = await runResult(
            O.events().onRowSave?.({
              row,
              rowKey,
              newRow: applyDraft(columns, row, changes),
              changes,
              isNew: false,
              parentKey: null,
            })
          );
          if (ok) count += Object.keys(changes).length;
          else if (cause !== undefined) {
            O.events().onError?.({ action: 'paste', error: cause, rowKeys: [rowKey] });
          }
        }
        return count;
      },
    }),
    [commitAsync, openSession, end, performDelete]
  );

  const confirmRef = useRef(confirm);
  confirmRef.current = confirm;
  const confirmDelete = useCallback(
    (yes: boolean) => {
      const c = confirmRef.current;
      setConfirm(null);
      if (yes && c) void performDelete(c.rowKeys, c.rows);
    },
    [performDelete]
  );

  return { session, batch, actions, confirm, confirmDelete, commitAsync, endSession: end };
}
