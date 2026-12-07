import { createRef } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { RdsTreeGrid } from "../RdsTreeGrid";
import type { TreeGridApi } from "../types";
import type { GridColumn } from "../../core/types";
import {
  editingFeature,
  selectionFeature,
  type EditMode,
} from "../../features";

interface Row {
  id: string;
  name: string;
  qty: number | null;
  done: boolean;
  kind: string | null;
  notes: string;
  due: string;
}

const makeData = (): Row[] => [
  {
    id: "a",
    name: "Alpha",
    qty: 1,
    done: false,
    kind: "x",
    notes: "n1",
    due: "2024-01-02",
  },
  {
    id: "b",
    name: "Beta",
    qty: 2,
    done: true,
    kind: "y",
    notes: "n2",
    due: "2024-02-03",
  },
  {
    id: "c",
    name: "Gamma",
    qty: 3,
    done: false,
    kind: null,
    notes: "n3",
    due: "2024-03-04",
  },
];

const columns: GridColumn<Row>[] = [
  { field: "name", headerText: "Name", width: 160, required: true },
  { field: "qty", headerText: "Qty", width: 100, type: "number" },
  { field: "done", headerText: "Done", width: 80, type: "boolean" },
  {
    field: "kind",
    headerText: "Kind",
    width: 100,
    editOptions: [
      { value: "x", label: "Ex" },
      { value: "y", label: "Why" },
    ],
  },
  { field: "notes", headerText: "Notes", width: 120, editType: "textarea" },
  { field: "due", headerText: "Due", width: 120, type: "date" },
];

const nameOnly: GridColumn<Row>[] = [
  { field: "name", headerText: "Name", width: 160, required: true },
  {
    field: "qty",
    headerText: "Qty",
    width: 100,
    type: "number",
    validate: (v) =>
      typeof v === "number" && v < 0 ? "Must be positive" : null,
  },
];

interface SetupOptions {
  mode: EditMode;
  cols?: GridColumn<Row>[];
  allowAdding?: boolean;
  allowDeleting?: boolean;
  confirmDelete?: boolean;
  trigger?: "doubleClick" | "click" | "none";
  enterStartsEdit?: boolean;
  saveUnchanged?: boolean;
  toolbar?: ("add" | "edit" | "delete" | "update" | "cancel")[];
  handlers?: Record<string, jest.Mock>;
}

function setup(o: SetupOptions) {
  const ref = createRef<TreeGridApi<Row>>();
  const features = [
    selectionFeature({ mode: "multiple" }),
    editingFeature({
      mode: o.mode,
      allowAdding: o.allowAdding,
      allowDeleting: o.allowDeleting,
      confirmDelete: o.confirmDelete,
      trigger: o.trigger,
      enterStartsEdit: o.enterStartsEdit,
      saveUnchanged: o.saveUnchanged,
    }),
  ];
  const data = makeData();
  const ui = render(
    <RdsTreeGrid<Row>
      ref={ref}
      data={data}
      columns={o.cols ?? columns}
      rowKey="id"
      height={400}
      features={features}
      toolbar={o.toolbar}
      {...(o.handlers ?? {})}
    />
  );
  return { ref, ui, data };
}

const cell = (key: string, field: string) =>
  document.querySelector<HTMLElement>(
    `[data-rtg-row="${key}"] [data-field="${field}"]`
  )!;

const api = (ref: { current: TreeGridApi<Row> | null }) => ref.current!;

describe("row editing", () => {
  it("double click opens the row editor, Enter saves the changes", async () => {
    const onRowSave = jest.fn();
    const onEditStart = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave, onEditStart },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    expect(onEditStart).toHaveBeenCalledWith(
      expect.objectContaining({ rowKey: "a", isNew: false })
    );
    expect(api(ref).isEditing()).toBe(true);
    fireEvent.change(input, { target: { value: "Alpha 2" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    const args = onRowSave.mock.calls[0][0];
    expect(args.changes).toEqual({ name: "Alpha 2" });
    expect(args.newRow.name).toBe("Alpha 2");
    expect(args.isNew).toBe(false);
    await waitFor(() => expect(api(ref).isEditing()).toBe(false));
  });

  it("Escape cancels without saving and reports onEditCancel", async () => {
    const onRowSave = jest.fn();
    const onEditCancel = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave, onEditCancel },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "X" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onRowSave).not.toHaveBeenCalled();
    expect(onEditCancel).toHaveBeenCalledWith(
      expect.objectContaining({ rowKey: "a" })
    );
    expect(api(ref).isEditing()).toBe(false);
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
  });

  it("does not save when nothing changed, unless saveUnchanged", async () => {
    const onRowSave = jest.fn();
    const first = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), {
      key: "Enter",
    });
    await waitFor(() => expect(first.ref.current!.isEditing()).toBe(false));
    expect(onRowSave).not.toHaveBeenCalled();
    first.ui.unmount();

    const second = setup({
      mode: "row",
      cols: nameOnly,
      saveUnchanged: true,
      handlers: { onRowSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), {
      key: "Enter",
    });
    await waitFor(() => expect(onRowSave).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(second.ref.current!.isEditing()).toBe(false));
  });

  it("shows validation errors and keeps the editor open", async () => {
    const onRowSave = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const name = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(name, { target: { value: "" } });
    fireEvent.keyDown(name, { key: "Enter" });
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Name" })).toBeInvalid()
    );
    expect(onRowSave).not.toHaveBeenCalled();
    expect(api(ref).isEditing()).toBe(true);
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "ok" },
    });
    expect(screen.getByRole("textbox", { name: "Name" })).not.toBeInvalid();
  });

  it("uses the custom validate function", async () => {
    const onRowSave = jest.fn();
    setup({ mode: "row", cols: nameOnly, handlers: { onRowSave } });
    fireEvent.doubleClick(cell("a", "qty"));
    const qty = screen.getByRole("textbox", { name: "Qty" });
    fireEvent.change(qty, { target: { value: "-4" } });
    fireEvent.keyDown(qty, { key: "Enter" });
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Qty" })).toBeInvalid()
    );
    expect(
      screen.getByRole("textbox", { name: "Qty" }).closest(".rtg__editor")
    ).toHaveAttribute("title", "Must be positive");
    expect(onRowSave).not.toHaveBeenCalled();
  });

  it("onEditStart returning false blocks the edit", () => {
    const onEditStart = jest.fn(() => false);
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onEditStart },
    });
    fireEvent.doubleClick(cell("a", "name"));
    expect(onEditStart).toHaveBeenCalled();
    expect(api(ref).isEditing()).toBe(false);
  });

  it("keeps the editor open when onRowSave returns false", async () => {
    const onRowSave = jest.fn(() => false);
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "Z" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(api(ref).isEditing()).toBe(true);
  });

  it("async save that rejects reports onError and keeps the editor open", async () => {
    const onRowSave = jest.fn(() => Promise.reject(new Error("boom")));
    const onError = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave, onError },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "Z" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ action: "save" })
      )
    );
    expect(api(ref).isEditing()).toBe(true);
  });

  it("async save that resolves closes the editor", async () => {
    const onRowSave = jest.fn(() => Promise.resolve());
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "Z" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(api(ref).isEditing()).toBe(false));
  });

  it("starting an edit on another row saves the current one first", async () => {
    const onRowSave = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "A2" },
    });
    act(() => api(ref).startEdit("b"));
    await waitFor(() => expect(onRowSave).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(within(cell("b", "name")).getByRole("textbox")).toBeInTheDocument()
    );
  });

  it("endEdit and cancelEdit work through the API", async () => {
    const onRowSave = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave },
    });
    act(() => api(ref).startEdit("a", "name"));
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "Q" },
    });
    let ok = false;
    await act(async () => {
      ok = await api(ref).endEdit();
    });
    expect(ok).toBe(true);
    expect(onRowSave).toHaveBeenCalledTimes(1);
    act(() => api(ref).startEdit("b", "name"));
    act(() => api(ref).cancelEdit());
    expect(api(ref).isEditing()).toBe(false);
  });

  it("F2 and enterStartsEdit start editing from the keyboard", () => {
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      enterStartsEdit: true,
    });
    const scroller = document.querySelector<HTMLElement>(".rtg__scroller")!;
    act(() => api(ref).focusCell("a", "name"));
    fireEvent.keyDown(scroller, { key: "F2" });
    expect(api(ref).isEditing()).toBe(true);
    act(() => api(ref).cancelEdit());
    fireEvent.keyDown(scroller, { key: "Enter" });
    expect(api(ref).isEditing()).toBe(true);
  });

  it("single click trigger starts editing", () => {
    const { ref } = setup({ mode: "row", cols: nameOnly, trigger: "click" });
    fireEvent.click(cell("a", "name"));
    expect(api(ref).isEditing()).toBe(true);
  });
});

describe("editors by type", () => {
  it("renders every built-in editor and writes typed values", async () => {
    const onRowSave = jest.fn();
    setup({ mode: "row", handlers: { onRowSave } });
    fireEvent.doubleClick(cell("a", "name"));
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "N" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Qty" }), {
      target: { value: "42" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Done" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Kind" }), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Notes" }), {
      target: { value: "hi" },
    });
    const due = document.querySelector<HTMLInputElement>('input[type="date"]')!;
    fireEvent.change(due, { target: { value: "2025-05-06" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Notes" }), {
      key: "Enter",
    });
    expect(onRowSave).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Notes" }), {
      key: "Enter",
      ctrlKey: true,
    });
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].changes).toEqual({
      name: "N",
      qty: 42,
      done: true,
      kind: "y",
      notes: "hi",
      due: "2025-05-06",
    });
  });

  it("select editor clears to null with the empty option", async () => {
    const onRowSave = jest.fn();
    setup({ mode: "row", handlers: { onRowSave } });
    fireEvent.doubleClick(cell("a", "name"));
    fireEvent.change(screen.getByRole("combobox", { name: "Kind" }), {
      target: { value: "" },
    });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), {
      key: "Enter",
    });
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].changes).toEqual({ kind: null });
  });

  it("uses a custom column editor and its callbacks", async () => {
    const onRowSave = jest.fn();
    const custom: GridColumn<Row>[] = [
      {
        field: "name",
        headerText: "Name",
        width: 160,
        editor: ({ value, onChange, commit, cancel }) => (
          <div>
            <input
              aria-label="custom"
              value={String(value)}
              onChange={(e) => onChange(e.target.value)}
            />
            <button onClick={commit}>go</button>
            <button onClick={cancel}>stop</button>
          </div>
        ),
      },
    ];
    const { ref } = setup({
      mode: "row",
      cols: custom,
      handlers: { onRowSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    fireEvent.change(screen.getByLabelText("custom"), {
      target: { value: "Cu" },
    });
    fireEvent.click(screen.getByText("go"));
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].changes).toEqual({ name: "Cu" });
    act(() => api(ref).startEdit("b", "name"));
    fireEvent.click(screen.getByText("stop"));
    expect(api(ref).isEditing()).toBe(false);
  });
});

describe("cell editing", () => {
  it("edits a single cell and Enter saves it", async () => {
    const onRowSave = jest.fn();
    const { ref } = setup({
      mode: "cell",
      cols: nameOnly,
      handlers: { onRowSave },
    });
    fireEvent.doubleClick(cell("b", "name"));
    expect(screen.queryByRole("textbox", { name: "Qty" })).toBeNull();
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "Bee" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].changes).toEqual({ name: "Bee" });
    await waitFor(() => expect(api(ref).isEditing()).toBe(false));
  });

  it("Tab saves and moves to the next cell, Shift+Tab to the previous", async () => {
    const onRowSave = jest.fn();
    setup({ mode: "cell", cols: nameOnly, handlers: { onRowSave } });
    fireEvent.doubleClick(cell("a", "name"));
    const name = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(name, { target: { value: "Al" } });
    fireEvent.keyDown(name, { key: "Tab" });
    await waitFor(() => expect(onRowSave).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull()
    );
    fireEvent.doubleClick(cell("a", "qty"));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Qty" }), {
      key: "Tab",
      shiftKey: true,
    });
    await waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "Qty" })).toBeNull()
    );
  });

  it("blur outside commits, blur inside the editor does not", async () => {
    const onRowSave = jest.fn();
    setup({ mode: "cell", cols: nameOnly, handlers: { onRowSave } });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "B1" } });
    fireEvent.blur(input, { relatedTarget: input });
    expect(onRowSave).not.toHaveBeenCalled();
    fireEvent.blur(input, { relatedTarget: null });
    await waitFor(() => expect(onRowSave).toHaveBeenCalledTimes(1));
  });

  it("startEdit on an unknown or non-editable cell does nothing", () => {
    const cols: GridColumn<Row>[] = [
      { field: "name", headerText: "Name", width: 160, allowEditing: false },
      { field: "qty", headerText: "Qty", width: 100, type: "number" },
    ];
    const { ref } = setup({ mode: "cell", cols });
    act(() => api(ref).startEdit("a", "name"));
    expect(api(ref).isEditing()).toBe(false);
    act(() => api(ref).startEdit("zzz", "qty"));
    expect(api(ref).isEditing()).toBe(false);
    act(() => api(ref).startEdit("a"));
    expect(api(ref).isEditing()).toBe(true);
    expect(screen.getByRole("textbox", { name: "Qty" })).toBeInTheDocument();
  });
});

describe("batch editing", () => {
  it("collects edits, marks deletes and saves them together", async () => {
    const onBatchSave = jest.fn();
    const { ref } = setup({
      mode: "batch",
      cols: nameOnly,
      allowDeleting: true,
      confirmDelete: false,
      handlers: { onBatchSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "Batch A" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(api(ref).getBatchChanges().changed).toHaveLength(1)
    );
    expect(screen.getByText("Batch A")).toBeInTheDocument();
    act(() => api(ref).deleteRows(["c"]));
    await waitFor(() =>
      expect(api(ref).getBatchChanges().deleted).toHaveLength(1)
    );
    let ok = false;
    await act(async () => {
      ok = await api(ref).saveBatch();
    });
    expect(ok).toBe(true);
    const args = onBatchSave.mock.calls[0][0];
    expect(args.changed[0].changes).toEqual({ name: "Batch A" });
    expect(args.deleted[0].rowKey).toBe("c");
    expect(api(ref).getBatchChanges().changed).toHaveLength(0);
  });

  it("cancelBatch discards pending changes", async () => {
    const onBatchSave = jest.fn();
    const { ref } = setup({
      mode: "batch",
      cols: nameOnly,
      handlers: { onBatchSave },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "Temp" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(api(ref).getBatchChanges().changed).toHaveLength(1)
    );
    act(() => api(ref).cancelBatch());
    expect(api(ref).getBatchChanges().changed).toHaveLength(0);
    expect(screen.queryByText("Temp")).toBeNull();
    let ok = false;
    await act(async () => {
      ok = await api(ref).saveBatch();
    });
    expect(ok).toBe(true);
    expect(onBatchSave).not.toHaveBeenCalled();
  });

  it("editing a cell back to its original value drops the pending change", async () => {
    const { ref } = setup({ mode: "batch", cols: nameOnly });
    fireEvent.doubleClick(cell("a", "name"));
    let input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "Tmp" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(api(ref).getBatchChanges().changed).toHaveLength(1)
    );
    fireEvent.doubleClick(cell("a", "name"));
    input = screen.getByRole("textbox", { name: "Name" });
    expect(input).toHaveValue("Tmp");
    fireEvent.change(input, { target: { value: "Alpha" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(api(ref).getBatchChanges().changed).toHaveLength(0)
    );
  });

  it("adds pending rows, edits them, and sends them on save", async () => {
    const onBatchSave = jest.fn();
    const { ref } = setup({
      mode: "batch",
      cols: nameOnly,
      allowAdding: true,
      allowDeleting: true,
      confirmDelete: false,
      handlers: { onBatchSave },
    });
    act(() => api(ref).addRow({ name: "Fresh" }));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(api(ref).getBatchChanges().added).toHaveLength(1)
    );
    const added = api(ref).getBatchChanges().added[0];
    act(() => api(ref).deleteRows([added.tempKey]));
    await waitFor(() =>
      expect(api(ref).getBatchChanges().added).toHaveLength(0)
    );
    act(() => api(ref).addRow({ name: "Again" }));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), {
      key: "Enter",
    });
    await waitFor(() =>
      expect(api(ref).getBatchChanges().added).toHaveLength(1)
    );
    const key = api(ref).getBatchChanges().added[0].tempKey;
    act(() => api(ref).startEdit(key, "name"));
    const edit = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(edit, { target: { value: "Again 2" } });
    fireEvent.keyDown(edit, { key: "Enter" });
    await act(async () => {
      await api(ref).saveBatch();
    });
    expect(onBatchSave.mock.calls[0][0].added[0].row.name).toBe("Again 2");
  });

  it("reports a failing batch save and keeps the changes", async () => {
    const onBatchSave = jest.fn(() => Promise.reject(new Error("nope")));
    const onError = jest.fn();
    const { ref } = setup({
      mode: "batch",
      cols: nameOnly,
      handlers: { onBatchSave, onError },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "Keep" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(api(ref).getBatchChanges().changed).toHaveLength(1)
    );
    let ok = true;
    await act(async () => {
      ok = await api(ref).saveBatch();
    });
    expect(ok).toBe(false);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ action: "batchSave" })
    );
    expect(api(ref).getBatchChanges().changed).toHaveLength(1);
  });

  it("toolbar Update and Cancel act on the batch", async () => {
    const onBatchSave = jest.fn();
    setup({
      mode: "batch",
      cols: nameOnly,
      toolbar: ["update", "cancel"],
      handlers: { onBatchSave },
    });
    expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
    fireEvent.doubleClick(cell("a", "name"));
    let input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "T1" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByRole("button", { name: "Update (1)" });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Update" })).toBeDisabled()
    );
    fireEvent.doubleClick(cell("a", "name"));
    input = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "T2" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.click(await screen.findByRole("button", { name: "Update (1)" }));
    await waitFor(() => expect(onBatchSave).toHaveBeenCalledTimes(1));
  });

  it("paste values go to pending changes in batch mode", async () => {
    const { ref } = setup({ mode: "batch", cols: nameOnly });
    const scroller = document.querySelector<HTMLElement>(".rtg__scroller")!;
    act(() => api(ref).focusCell("a", "name"));
    fireEvent.paste(scroller, { clipboardData: { getData: () => "Pasted" } });
    await waitFor(() =>
      expect(api(ref).getBatchChanges().changed).toHaveLength(1)
    );
  });

  it("paste values call onRowSave per row in row mode", async () => {
    const onRowSave = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      handlers: { onRowSave },
    });
    const scroller = document.querySelector<HTMLElement>(".rtg__scroller")!;
    act(() => api(ref).focusCell("a", "name"));
    fireEvent.paste(scroller, { clipboardData: { getData: () => "Pasted" } });
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].changes).toEqual({ name: "Pasted" });
  });
});

describe("add and delete rows", () => {
  it("adds a row inline at the top and saves it", async () => {
    const onRowSave = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      allowAdding: true,
      toolbar: ["add"],
      handlers: { onRowSave },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    const input = await screen.findByRole("textbox", { name: "Name" });
    fireEvent.change(input, { target: { value: "New one" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    const args = onRowSave.mock.calls[0][0];
    expect(args.isNew).toBe(true);
    expect(args.position).toBe("top");
    expect(args.newRow.name).toBe("New one");
    await waitFor(() => expect(api(ref).isEditing()).toBe(false));
  });

  it("adds relative to a row (below) and cancels a new row", async () => {
    const onEditCancel = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      allowAdding: true,
      handlers: { onEditCancel },
    });
    act(() => api(ref).addRow({}, { position: "below", targetKey: "a" }));
    const input = await screen.findByRole("textbox", { name: "Name" });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onEditCancel).toHaveBeenCalledWith(
      expect.objectContaining({ isNew: true })
    );
    act(() => api(ref).addRow({}, { position: "bottom" }));
    expect(
      await screen.findByRole("textbox", { name: "Name" })
    ).toBeInTheDocument();
    act(() => api(ref).cancelEdit());
    act(() => api(ref).addRow({}, { parentKey: "a" }));
    expect(
      await screen.findByRole("textbox", { name: "Name" })
    ).toBeInTheDocument();
  });

  it("addRow does nothing without allowAdding, or when onEditStart blocks it", () => {
    const first = setup({ mode: "row", cols: nameOnly });
    act(() => api(first.ref).addRow());
    expect(api(first.ref).isEditing()).toBe(false);
    first.ui.unmount();
    const onEditStart = jest.fn(() => false);
    const second = setup({
      mode: "row",
      cols: nameOnly,
      allowAdding: true,
      handlers: { onEditStart },
    });
    act(() => api(second.ref).addRow());
    expect(onEditStart).toHaveBeenCalledWith(
      expect.objectContaining({ isNew: true })
    );
    expect(api(second.ref).isEditing()).toBe(false);
  });

  it("addRow while editing saves the open edit first", async () => {
    const onRowSave = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      allowAdding: true,
      handlers: { onRowSave },
    });
    act(() => api(ref).startEdit("a", "name"));
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "chg" },
    });
    act(() => api(ref).addRow());
    await waitFor(() => expect(onRowSave).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onRowSave.mock.calls[0][0].isNew).toBe(false));
  });

  it("deletes after confirmation and can decline", async () => {
    const onRowDelete = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      allowDeleting: true,
      handlers: { onRowDelete },
    });
    act(() => api(ref).deleteRows(["a"]));
    expect(await screen.findByText("Delete record?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(screen.queryByText("Delete record?")).toBeNull()
    );
    expect(onRowDelete).not.toHaveBeenCalled();
    act(() => api(ref).deleteRows(["a", "b"]));
    expect(await screen.findByText("Delete 2 records?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(onRowDelete).toHaveBeenCalledTimes(1));
    expect(onRowDelete.mock.calls[0][0].rowKeys).toEqual(["a", "b"]);
  });

  it("deletes without confirmation, ignores unknown keys, and reports failures", async () => {
    const onRowDelete = jest.fn(() => Promise.reject(new Error("x")));
    const onError = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      allowDeleting: true,
      confirmDelete: false,
      handlers: { onRowDelete, onError },
    });
    act(() => api(ref).deleteRows(["nope"]));
    expect(onRowDelete).not.toHaveBeenCalled();
    act(() => api(ref).deleteRows([]));
    act(() => api(ref).startEdit("a", "name"));
    act(() => api(ref).deleteRows(["a"]));
    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ action: "delete" })
      )
    );
    expect(api(ref).isEditing()).toBe(false);
  });

  it("toolbar Delete removes the selected row; Delete key too", async () => {
    const onRowDelete = jest.fn();
    const { ref } = setup({
      mode: "row",
      cols: nameOnly,
      allowDeleting: true,
      confirmDelete: false,
      toolbar: ["delete", "edit"],
      handlers: { onRowDelete },
    });
    act(() => api(ref).selectRow("b"));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(onRowDelete).toHaveBeenCalledTimes(1));
    act(() => api(ref).focusCell("c", "name"));
    fireEvent.keyDown(document.querySelector(".rtg__scroller")!, {
      key: "Delete",
    });
    await waitFor(() => expect(onRowDelete).toHaveBeenCalledTimes(2));
    act(() => api(ref).selectRow("a"));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(api(ref).isEditing()).toBe(true);
  });
});

describe("dialog editing", () => {
  it("edits a row in the dialog and saves with the form submit", async () => {
    const onRowSave = jest.fn();
    const { ref } = setup({ mode: "dialog", handlers: { onRowSave } });
    fireEvent.doubleClick(cell("a", "name"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Edit record")).toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Name/ }), {
      target: { value: "Dlg" },
    });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Qty" }), {
      target: { value: "9" },
    });
    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Done" }));
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Notes" }), {
      target: { value: "nn" },
    });
    fireEvent.change(within(dialog).getByLabelText("Due"), {
      target: { value: "2025-01-01" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].changes).toEqual(
      expect.objectContaining({
        name: "Dlg",
        qty: 9,
        done: true,
        notes: "nn",
        due: "2025-01-01",
      })
    );
    await waitFor(() => expect(api(ref).isEditing()).toBe(false));
  });

  it("changes the select field through the MUI select", async () => {
    const onRowSave = jest.fn();
    setup({ mode: "dialog", handlers: { onRowSave } });
    fireEvent.doubleClick(cell("a", "name"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.mouseDown(within(dialog).getByRole("combobox", { name: "Kind" }));
    fireEvent.click(await screen.findByRole("option", { name: "Why" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].changes).toEqual({ kind: "y" });
  });

  it("clearing the select field sets null", async () => {
    const onRowSave = jest.fn();
    setup({ mode: "dialog", handlers: { onRowSave } });
    fireEvent.doubleClick(cell("a", "name"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.mouseDown(within(dialog).getByRole("combobox", { name: "Kind" }));
    fireEvent.click(await screen.findByRole("option", { name: "None" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].changes).toEqual({ kind: null });
  });

  it("shows validation errors, then Cancel closes the dialog", async () => {
    const onRowSave = jest.fn();
    const onEditCancel = jest.fn();
    const { ref } = setup({
      mode: "dialog",
      handlers: { onRowSave, onEditCancel },
    });
    fireEvent.doubleClick(cell("a", "name"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Name/ }), {
      target: { value: "" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Name is required")
    ).toBeInTheDocument();
    expect(onRowSave).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(onEditCancel).toHaveBeenCalled();
    await waitFor(() => expect(api(ref).isEditing()).toBe(false));
  });

  it("shows the save error from a rejected save as a form alert", async () => {
    const onRowSave = jest.fn(() =>
      Promise.reject(new Error("Server says no"))
    );
    setup({ mode: "dialog", handlers: { onRowSave, onError: jest.fn() } });
    fireEvent.doubleClick(cell("a", "name"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Name/ }), {
      target: { value: "Q" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Server says no"
    );
  });

  it("Escape closes the dialog", async () => {
    const { ref } = setup({ mode: "dialog" });
    fireEvent.doubleClick(cell("a", "name"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(api(ref).isEditing()).toBe(false));
  });

  it("add opens a dialog titled Add record", async () => {
    const onRowSave = jest.fn();
    setup({
      mode: "dialog",
      allowAdding: true,
      toolbar: ["add"],
      handlers: { onRowSave },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Add record")).toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Name/ }), {
      target: { value: "Brand" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onRowSave).toHaveBeenCalled());
    expect(onRowSave.mock.calls[0][0].isNew).toBe(true);
  });

  it("renders custom column editors in the dialog", async () => {
    const custom: GridColumn<Row>[] = [
      {
        field: "name",
        headerText: "Name",
        width: 160,
        required: true,
        editor: ({ value, onChange, error }) => (
          <div>
            <input
              aria-label="cust"
              value={String(value ?? "")}
              onChange={(e) => onChange(e.target.value)}
            />
            {error ? <em>err</em> : null}
          </div>
        ),
      },
    ];
    setup({ mode: "dialog", cols: custom });
    fireEvent.doubleClick(cell("a", "name"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("cust"), {
      target: { value: "" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Name is required")
    ).toBeInTheDocument();
  });
});
