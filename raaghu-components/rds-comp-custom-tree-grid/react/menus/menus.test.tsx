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
import type { RdsTreeGridProps, TreeGridApi } from "../types";
import type { GridColumn } from "../../core/types";
import {
  columnMenuFeature,
  editingFeature,
  filterFeature,
  groupFeature,
  selectionFeature,
  sortFeature,
  type GridFeature,
} from "../../features";
import { COLUMN_DRAG_MIME } from "./dnd";

interface Row {
  id: string;
  name: string;
  qty: number;
  done: boolean;
  due: string;
  team: string;
}

const data: Row[] = [
  {
    id: "a",
    name: "Alpha",
    qty: 1,
    done: false,
    due: "2024-01-02",
    team: "red",
  },
  {
    id: "b",
    name: "Beta",
    qty: 5,
    done: true,
    due: "2024-02-03",
    team: "blue",
  },
  {
    id: "c",
    name: "Gamma",
    qty: 9,
    done: false,
    due: "2024-03-04",
    team: "red",
  },
];

const columns: GridColumn<Row>[] = [
  { field: "name", headerText: "Name", width: 160 },
  { field: "qty", headerText: "Qty", width: 100, type: "number" },
  { field: "done", headerText: "Done", width: 90, type: "boolean" },
  { field: "due", headerText: "Due", width: 120, type: "date" },
  { field: "team", headerText: "Team", width: 100, allowFiltering: false },
];

const shown = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-rtg-row]")).map(
    (el) => el.dataset.rtgRow
  );

function mount(
  features: GridFeature[],
  extra: Partial<RdsTreeGridProps<Row>> = {},
  cols: GridColumn<Row>[] = columns
) {
  const ref = createRef<TreeGridApi<Row>>();
  const ui = render(
    <RdsTreeGrid<Row>
      ref={ref}
      data={data}
      columns={cols}
      rowKey="id"
      height={400}
      features={features}
      {...extra}
    />
  );
  return { ref, ui };
}

beforeAll(() => {
  Range.prototype.getBoundingClientRect = () =>
    ({ width: 50, height: 10 } as DOMRect);
  document.execCommand = jest.fn(() => true);
});

const openMenu = async (column: string) => {
  fireEvent.click(
    screen.getByRole("button", { name: `${column} column menu` })
  );
  return screen.findByRole("menu", { name: `${column} column menu` });
};

describe("FilterBar", () => {
  const features = [filterFeature({ ui: "bar" })];

  it("renders one input per filterable column and filters text on typing (debounced)", async () => {
    const onFilterChange = jest.fn();
    mount(features, { onFilterChange });
    expect(screen.queryByRole("textbox", { name: "Filter Team" })).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Filter Name" }), {
      target: { value: "ta" },
    });
    await waitFor(() => expect(shown()).toEqual(["b"]));
    expect(onFilterChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        columns: [{ field: "name", operator: "contains", value: "ta" }],
      })
    );
  });

  it("Enter applies immediately, Escape clears", () => {
    mount(features);
    const input = screen.getByRole("textbox", { name: "Filter Name" });
    fireEvent.change(input, { target: { value: "=Alpha" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(shown()).toEqual(["a"]);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveValue("");
    expect(shown()).toEqual(["a", "b", "c"]);
  });

  it("understands number operators and ranges", () => {
    mount(features);
    const qty = screen.getByRole("textbox", { name: "Filter Qty" });
    expect(qty).toHaveAttribute("placeholder", ">5, 1..9");
    for (const [text, rows] of [
      [">4", ["b", "c"]],
      [">=5", ["b", "c"]],
      ["<5", ["a"]],
      ["<=5", ["a", "b"]],
      ["!=5", ["a", "c"]],
      ["2..9", ["b", "c"]],
      ["5", ["b"]],
    ] as const) {
      fireEvent.change(qty, { target: { value: text } });
      fireEvent.keyDown(qty, { key: "Enter" });
      expect(shown()).toEqual(rows);
    }
    fireEvent.change(qty, { target: { value: "abc" } });
    fireEvent.keyDown(qty, { key: "Enter" });
    expect(shown()).toEqual(["a", "b", "c"]);
  });

  it("negated text and date range filters", () => {
    mount(features);
    const name = screen.getByRole("textbox", { name: "Filter Name" });
    fireEvent.change(name, { target: { value: "!a" } });
    fireEvent.keyDown(name, { key: "Enter" });
    expect(shown()).toEqual([]);
    fireEvent.change(name, { target: { value: "" } });
    fireEvent.keyDown(name, { key: "Enter" });
    const due = screen.getByRole("textbox", { name: "Filter Due" });
    fireEvent.change(due, { target: { value: "2024-02-01..2024-12-31" } });
    fireEvent.keyDown(due, { key: "Enter" });
    expect(shown()).toEqual(["b", "c"]);
  });

  it("boolean columns use a select", () => {
    mount(features);
    const sel = screen.getByRole("combobox", { name: "Filter Done" });
    fireEvent.change(sel, { target: { value: "true" } });
    expect(shown()).toEqual(["b"]);
    fireEvent.change(sel, { target: { value: "false" } });
    expect(shown()).toEqual(["a", "c"]);
    fireEvent.change(sel, { target: { value: "" } });
    expect(shown()).toEqual(["a", "b", "c"]);
  });

  it("shows the active filter in the input and resets it on clearFilter", () => {
    const { ref } = mount(features, {
      defaultFilter: {
        columns: [
          { field: "name", operator: "equals", value: "Beta" },
          { field: "qty", operator: "between", value: 1, value2: 9 },
        ],
      },
    });
    expect(screen.getByRole("textbox", { name: "Filter Name" })).toHaveValue(
      "=Beta"
    );
    expect(screen.getByRole("textbox", { name: "Filter Qty" })).toHaveValue(
      "1..9"
    );
    act(() => ref.current!.clearFilter());
    expect(screen.getByRole("textbox", { name: "Filter Name" })).toHaveValue(
      ""
    );
    act(() =>
      ref.current!.setFilter({
        columns: [
          { field: "name", operator: "notContains", value: "z" },
          { field: "qty", operator: "gt", value: 1 },
          { field: "due", operator: "gte", value: "2024-01-01" },
        ],
      })
    );
    expect(screen.getByRole("textbox", { name: "Filter Name" })).toHaveValue(
      "!z"
    );
    expect(screen.getByRole("textbox", { name: "Filter Qty" })).toHaveValue(
      ">1"
    );
    expect(screen.getByRole("textbox", { name: "Filter Due" })).toHaveValue(
      ">=2024-01-01"
    );
    act(() =>
      ref.current!.setFilter({
        columns: [
          { field: "name", operator: "contains", value: "a" },
          { field: "qty", operator: "lt", value: 4 },
          { field: "due", operator: "lte", value: "2024-05-05" },
        ],
      })
    );
    expect(screen.getByRole("textbox", { name: "Filter Name" })).toHaveValue(
      "a"
    );
    expect(screen.getByRole("textbox", { name: "Filter Qty" })).toHaveValue(
      "<4"
    );
    expect(screen.getByRole("textbox", { name: "Filter Due" })).toHaveValue(
      "<=2024-05-05"
    );
    act(() =>
      ref.current!.setFilter({
        columns: [
          { field: "name", operator: "notEquals", value: "q" },
          { field: "qty", operator: "isEmpty" },
        ],
      })
    );
    expect(screen.getByRole("textbox", { name: "Filter Name" })).toHaveValue(
      "!=q"
    );
    expect(screen.getByRole("textbox", { name: "Filter Qty" })).toHaveValue("");
  });
});

describe("ColumnMenu", () => {
  const full = [
    sortFeature(),
    filterFeature(),
    groupFeature(),
    columnMenuFeature(),
  ];

  it("lists sort, filter, group and layout actions", async () => {
    mount(full);
    const menu = await openMenu("Name");
    for (const label of [
      "Sort ascending",
      "Sort descending",
      "Filter…",
      "Group by this column",
      "Autofit this column",
      "Autofit all columns",
      "Hide column",
      "Columns…",
    ]) {
      expect(
        within(menu).getByRole("menuitem", { name: label })
      ).toBeInTheDocument();
    }
    expect(
      within(menu).queryByRole("menuitem", { name: "Clear sort" })
    ).toBeNull();
  });

  it("sorts ascending, descending and clears the sort", async () => {
    const onSortChange = jest.fn();
    mount(full, { onSortChange });
    let menu = await openMenu("Name");
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Sort descending" })
    );
    expect(onSortChange).toHaveBeenLastCalledWith([
      { field: "name", direction: "desc" },
    ]);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(shown()).toEqual(["c", "b", "a"]);
    menu = await openMenu("Name");
    expect(
      within(menu).getByRole("menuitem", { name: "Sort descending" })
    ).toHaveClass("Mui-selected");
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Sort ascending" })
    );
    await waitFor(() => expect(shown()).toEqual(["a", "b", "c"]));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    menu = await openMenu("Name");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Clear sort" }));
    expect(onSortChange).toHaveBeenLastCalledWith([]);
  });

  it("hides a column and brings it back through the column chooser", async () => {
    mount(full);
    const menu = await openMenu("Qty");
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Hide column" })
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Qty column menu" })
      ).toBeNull()
    );
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    const menu2 = await openMenu("Name");
    fireEvent.click(within(menu2).getByRole("menuitem", { name: "Columns…" }));
    const group = await screen.findByRole("group", { name: "Columns" });
    fireEvent.change(screen.getByPlaceholderText("Find column"), {
      target: { value: "qt" },
    });
    fireEvent.click(within(group).getByRole("checkbox", { name: "Qty" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Qty column menu", hidden: true })
      ).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
  });

  it("autofits one column and all columns", async () => {
    mount(full);
    let menu = await openMenu("Name");
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Autofit this column" })
    );
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    menu = await openMenu("Name");
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Autofit all columns" })
    );
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("groups and ungroups by the column", async () => {
    const onGroupByChange = jest.fn();
    mount(full, { onGroupByChange });
    let menu = await openMenu("Team");
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Group by this column" })
    );
    expect(onGroupByChange).toHaveBeenLastCalledWith(["team"]);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    menu = await openMenu("Team");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Ungroup" }));
    expect(onGroupByChange).toHaveBeenLastCalledWith([]);
  });

  it("filters by condition from the menu, then clears it", async () => {
    const onFilterChange = jest.fn();
    mount(full, { onFilterChange });
    let menu = await openMenu("Name");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Filter…" }));
    const value = await screen.findByRole("textbox", { name: "Value" });
    fireEvent.change(value, { target: { value: "amma" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(shown()).toEqual(["c"]));
    expect(onFilterChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        columns: [
          expect.objectContaining({
            field: "name",
            operator: "contains",
            value: "amma",
          }),
        ],
      })
    );
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(screen.getByRole("img", { name: "Filtered" })).toBeInTheDocument();
    menu = await openMenu("Name");
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Clear filter" })
    );
    await waitFor(() => expect(shown()).toEqual(["a", "b", "c"]));
  });

  it("only shows the actions that are enabled and not blocked per column", async () => {
    const cols: GridColumn<Row>[] = [
      {
        field: "name",
        headerText: "Name",
        width: 160,
        allowSorting: false,
        allowFiltering: false,
        allowGrouping: false,
        allowHiding: false,
      },
      { field: "qty", headerText: "Qty", width: 100 },
    ];
    mount(
      [
        sortFeature(),
        filterFeature(),
        groupFeature(),
        columnMenuFeature({ hide: false }),
      ],
      {},
      cols
    );
    const menu = await openMenu("Name");
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((m) => m.textContent)
    ).toEqual(["Autofit this column", "Autofit all columns"]);
  });

  it("closes on Escape", async () => {
    mount(full);
    const menu = await openMenu("Name");
    fireEvent.keyDown(menu, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });
});

describe("FilterPanel", () => {
  const openFilter = async (column: string) => {
    const menu = await openMenu(column);
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Filter…" }));
    await screen.findByRole("button", { name: "Apply" });
  };
  const pickOperator = async (label: string) => {
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Operator" }));
    fireEvent.click(await screen.findByRole("option", { name: label }));
  };
  const closed = () =>
    waitFor(() =>
      expect(screen.queryByRole("button", { name: "Apply" })).toBeNull()
    );
  const features = [filterFeature(), columnMenuFeature()];

  it.each([
    ["Equals", "Beta", ["b"]],
    ["Does not equal", "Beta", ["a", "c"]],
    ["Starts with", "ga", ["c"]],
    ["Ends with", "ta", ["b"]],
    ["Does not contain", "a", []],
  ])("applies the text operator %s", async (op, text, rows) => {
    mount(features);
    await openFilter("Name");
    await pickOperator(op);
    fireEvent.change(screen.getByRole("textbox", { name: "Value" }), {
      target: { value: text },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(shown()).toEqual(rows));
  });

  it("no-value operators apply without text", async () => {
    mount(features);
    await openFilter("Name");
    await pickOperator("Is empty");
    expect(screen.queryByRole("textbox", { name: "Value" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(shown()).toEqual([]));
  });

  it("Clear removes the filter", async () => {
    mount(features, {
      defaultFilter: {
        columns: [{ field: "name", operator: "equals", value: "Beta" }],
      },
    });
    expect(shown()).toEqual(["b"]);
    await openFilter("Name");
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(shown()).toEqual(["a", "b", "c"]));
  });

  it("empty condition text applies no filter", async () => {
    mount(features);
    await openFilter("Name");
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await closed();
    expect(shown()).toEqual(["a", "b", "c"]);
  });

  it("numeric columns offer comparison and between operators", async () => {
    mount(features);
    await openFilter("Qty");
    expect(screen.queryByRole("tab", { name: "Values" })).toBeNull();
    await pickOperator("Between");
    fireEvent.change(screen.getByRole("textbox", { name: "From" }), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "To" }), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(shown()).toEqual(["b", "c"]));
    await closed();
    await openFilter("Qty");
    expect(screen.getByRole("textbox", { name: "From" })).toHaveValue("2");
    await pickOperator(">");
    const value = screen.getByRole("textbox", { name: "Value" });
    fireEvent.change(value, { target: { value: "5" } });
    fireEvent.keyDown(value, { key: "Enter" });
    await waitFor(() => expect(shown()).toEqual(["c"]));
  }, 30000);

  it("date columns use a date input", async () => {
    mount(features);
    await openFilter("Due");
    await pickOperator("≥");
    const input =
      document.querySelector<HTMLInputElement>('input[type="date"]')!;
    fireEvent.change(input, { target: { value: "2024-02-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(shown()).toEqual(["b", "c"]));
  });

  it("boolean columns offer a Yes / No select", async () => {
    mount(features);
    await openFilter("Done");
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Value" }));
    fireEvent.click(await screen.findByRole("option", { name: "No" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(shown()).toEqual(["a", "c"]));
  });

  it('values tab: unticking values filters with "in", select all clears', async () => {
    const onFilterChange = jest.fn();
    mount(features, { onFilterChange });
    await openFilter("Name");
    fireEvent.click(screen.getByRole("tab", { name: "Values" }));
    const group = await screen.findByRole("group", { name: "Values" });
    await waitFor(() =>
      expect(within(group).getAllByRole("checkbox")).toHaveLength(3)
    );
    fireEvent.click(within(group).getByRole("checkbox", { name: "Alpha" }));
    fireEvent.click(within(group).getByRole("checkbox", { name: "Gamma" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(shown()).toEqual(["b"]));
    expect(onFilterChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        columns: [{ field: "name", operator: "in", value: ["Beta"] }],
      })
    );
    await closed();
    await openFilter("Name");
    const group2 = await screen.findByRole("group", { name: "Values" });
    await waitFor(() =>
      expect(
        within(group2).getByRole("checkbox", { name: "Beta" })
      ).toBeChecked()
    );
    expect(
      within(group2).getByRole("checkbox", { name: "Alpha" })
    ).not.toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "(Select all)" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "(Select all)" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "(Select all)" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(shown()).toEqual(["a", "b", "c"]));
  }, 15000);

  it("values tab: search narrows the list", async () => {
    mount(features);
    await openFilter("Name");
    fireEvent.click(screen.getByRole("tab", { name: "Values" }));
    const group = await screen.findByRole("group", { name: "Values" });
    await waitFor(() =>
      expect(within(group).getAllByRole("checkbox")).toHaveLength(3)
    );
    fireEvent.change(screen.getByPlaceholderText("Search values"), {
      target: { value: "gam" },
    });
    expect(within(group).getAllByRole("checkbox")).toHaveLength(1);
  });

  it('restores an existing "in" filter on the values tab', async () => {
    mount(features, {
      defaultFilter: {
        columns: [{ field: "name", operator: "in", value: ["Beta"] }],
      },
    });
    await openFilter("Name");
    const group = await screen.findByRole("group", { name: "Values" });
    await waitFor(() =>
      expect(
        within(group).getByRole("checkbox", { name: "Beta" })
      ).toBeChecked()
    );
    expect(
      within(group).getByRole("checkbox", { name: "Alpha" })
    ).not.toBeChecked();
  });

  it("restores a notIn filter", async () => {
    mount(features, {
      defaultFilter: {
        columns: [{ field: "name", operator: "notIn", value: ["Beta"] }],
      },
    });
    await openFilter("Name");
    const group = await screen.findByRole("group", { name: "Values" });
    await waitFor(() =>
      expect(
        within(group).getByRole("checkbox", { name: "Alpha" })
      ).toBeChecked()
    );
    expect(
      within(group).getByRole("checkbox", { name: "Beta" })
    ).not.toBeChecked();
  });

  it("shows a message when the server values fail to load", async () => {
    const getFilterValues = jest.fn(() => Promise.reject(new Error("x")));
    mount(features, { getFilterValues });
    await openFilter("Name");
    fireEvent.click(screen.getByRole("tab", { name: "Values" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load the values"
    );
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await closed();
    expect(shown()).toEqual(["a", "b", "c"]);
  });

  it("shows a loading state while server values are pending, then the list", async () => {
    let resolve: (v: Array<{ value: unknown; label: string }>) => void = () =>
      undefined;
    const getFilterValues = jest.fn(
      () =>
        new Promise<Array<{ value: unknown; label: string }>>(
          (r) => (resolve = r)
        )
    );
    mount(features, { getFilterValues });
    await openFilter("Name");
    fireEvent.click(screen.getByRole("tab", { name: "Values" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Loading");
    await act(async () => {
      resolve([
        { value: "Alpha", label: "Alpha" },
        { value: "", label: "" },
      ]);
    });
    const group = await screen.findByRole("group", { name: "Values" });
    expect(
      within(group).getByRole("checkbox", { name: "(Blanks)" })
    ).toBeInTheDocument();
  });
});

describe("ContextMenu", () => {
  const open = (key: string, field = "name") => {
    const target = document.querySelector<HTMLElement>(
      `[data-rtg-row="${key}"] [data-field="${field}"]`
    )!;
    fireEvent.contextMenu(target, { clientX: 20, clientY: 20 });
    return screen.findByRole("menu", { name: "Context menu" });
  };
  const gone = () =>
    waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

  it("does not open without items", () => {
    mount([]);
    fireEvent.contextMenu(
      document.querySelector('[data-rtg-row="a"] [data-field="name"]')!
    );
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("renders custom items with disabled, hidden and separator entries", async () => {
    const onClick = jest.fn();
    mount([], {
      contextMenuItems: [
        { id: "one", label: "One", onClick },
        { id: "sep", separator: true },
        { id: "two", label: "Two", disabled: () => true },
        { id: "three", label: "Three", hidden: () => true },
        { id: "noLabel" },
        { id: "icon", label: "Icon", icon: <span>*</span> },
      ],
    });
    const menu = await open("b");
    expect(within(menu).queryByText("Three")).toBeNull();
    expect(within(menu).getByRole("menuitem", { name: "Two" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(
      within(menu).getByRole("menuitem", { name: "noLabel" })
    ).toBeInTheDocument();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "One" }));
    expect(onClick).toHaveBeenCalledWith(
      expect.objectContaining({ area: "body", rowKey: "b", field: "name" })
    );
    await gone();
  });

  it("opens sub-menus on hover and keyboard and runs their items", async () => {
    const onChild = jest.fn();
    mount([], {
      contextMenuItems: [
        {
          id: "parent",
          label: "Parent",
          items: [
            { id: "child", label: "Child", onClick: onChild },
            {
              id: "inner",
              label: "Inner",
              items: [{ id: "leaf", label: "Leaf", onClick: onChild }],
            },
          ],
        },
        { id: "plain", label: "Plain" },
      ],
    });
    const menu = await open("a");
    const parent = within(menu).getByRole("menuitem", { name: /Parent/ });
    expect(parent).toHaveAttribute("aria-haspopup", "menu");
    fireEvent.mouseEnter(parent);
    await screen.findByRole("menuitem", { name: "Child" });
    expect(parent).toHaveAttribute("aria-expanded", "true");
    fireEvent.mouseEnter(
      within(menu).getByRole("menuitem", { name: "Plain", hidden: true })
    );
    await waitFor(() =>
      expect(screen.queryByRole("menuitem", { name: "Child" })).toBeNull()
    );
    fireEvent.keyDown(parent, { key: "ArrowRight" });
    await screen.findByRole("menuitem", { name: "Child" });
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /Inner/, hidden: true })
    );
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "Leaf", hidden: true })
    );
    expect(onChild).toHaveBeenCalledTimes(1);
  });

  it("clicking a parent item opens its sub-menu", async () => {
    mount([], {
      contextMenuItems: [
        {
          id: "parent",
          label: "Parent",
          items: [{ id: "child", label: "Child" }],
        },
      ],
    });
    const menu = await open("a");
    fireEvent.click(within(menu).getByRole("menuitem", { name: /Parent/ }));
    expect(
      await screen.findByRole("menuitem", { name: "Child" })
    ).toBeInTheDocument();
  });

  it("built-in copy and sort items resolve and run", async () => {
    const onSortChange = jest.fn();
    mount([sortFeature(), selectionFeature()], {
      onSortChange,
      contextMenuItems: [
        "copy",
        "copyWithHeaders",
        "sortAscending",
        "sortDescending",
        "clearSort",
        "autoFit",
        "autoFitAll",
        "expandAll",
        "collapseAll",
        "separator",
      ],
    });
    let menu = await open("a");
    const labels = within(menu)
      .getAllByRole("menuitem")
      .map((m) => m.textContent);
    expect(labels).toEqual(
      expect.arrayContaining(["Copy", "Copy with headers"])
    );
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Copy" }));
    await gone();
    menu = await open("a", "qty");
    const sortItem = within(menu)
      .getAllByRole("menuitem")
      .find((m) => /ascending/i.test(m.textContent ?? ""));
    expect(sortItem).toBeDefined();
    fireEvent.click(sortItem!);
    await waitFor(() => expect(onSortChange).toHaveBeenCalled());
  });

  it("built-in edit, add and delete items work with editing enabled", async () => {
    const onRowDelete = jest.fn();
    const { ref } = mount(
      [
        selectionFeature(),
        editingFeature({
          mode: "row",
          allowAdding: true,
          allowDeleting: true,
          confirmDelete: false,
        }),
      ],
      {
        onRowDelete,
        contextMenuItems: [
          "edit",
          "delete",
          "addAbove",
          "addBelow",
          "addChild",
          "save",
          "cancel",
        ],
      }
    );
    let menu = await open("a");
    expect(within(menu).queryByRole("menuitem", { name: "Save" })).toBeNull();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Edit" }));
    await waitFor(() => expect(ref.current!.isEditing()).toBe(true));
    await gone();
    menu = await open("b");
    expect(
      within(menu).getByRole("menuitem", { name: "Save" })
    ).toBeInTheDocument();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Cancel" }));
    await waitFor(() => expect(ref.current!.isEditing()).toBe(false));
    await gone();
    menu = await open("b");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Delete" }));
    await waitFor(() => expect(onRowDelete).toHaveBeenCalled());
    await gone();
    menu = await open("c");
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Add row below" })
    );
    await waitFor(() => expect(ref.current!.isEditing()).toBe(true));
  });

  it("header area menu gets the column context", async () => {
    const onClick = jest.fn();
    mount([], { contextMenuItems: [{ id: "h", label: "H", onClick }] });
    fireEvent.contextMenu(screen.getByRole("columnheader", { name: /^Name/ }), {
      clientX: 5,
      clientY: 5,
    });
    const menu = await screen.findByRole("menu", { name: "Context menu" });
    fireEvent.click(within(menu).getByRole("menuitem", { name: "H" }));
    expect(onClick).toHaveBeenCalledWith(
      expect.objectContaining({ area: "header", field: "name" })
    );
  });

  it("Escape closes the menu", async () => {
    mount([], { contextMenuItems: [{ id: "x", label: "X" }] });
    const menu = await open("a");
    fireEvent.keyDown(menu, { key: "Escape" });
    await gone();
  });
});

describe("GroupPanel", () => {
  const features = [groupFeature({ showGroupPanel: true })];
  const dropData = (field: string) => ({
    dataTransfer: {
      types: [COLUMN_DRAG_MIME],
      getData: (t: string) => (t === COLUMN_DRAG_MIME ? field : ""),
      dropEffect: "none",
    },
  });

  it("shows the hint, accepts a dropped column and removes it with the chip", async () => {
    const onGroupByChange = jest.fn();
    mount(features, { onGroupByChange });
    const panel = screen.getByRole("region", { name: "Group by" });
    expect(panel).toHaveTextContent(
      "Drag a column header here to group by that column"
    );
    fireEvent.dragOver(panel, dropData("team"));
    expect(panel).toHaveClass("rtg__group-panel--over");
    fireEvent.dragLeave(panel);
    expect(panel).not.toHaveClass("rtg__group-panel--over");
    fireEvent.dragOver(panel, dropData("team"));
    fireEvent.drop(panel, dropData("team"));
    expect(onGroupByChange).toHaveBeenLastCalledWith(["team"]);
    expect(panel).not.toHaveClass("rtg__group-panel--over");
    await waitFor(() => expect(panel).toHaveTextContent("Team"));
    fireEvent.drop(panel, dropData("name"));
    expect(onGroupByChange).toHaveBeenLastCalledWith(["team", "name"]);
    await waitFor(() =>
      expect(panel.querySelectorAll(".rtg__group-sep")).toHaveLength(1)
    );
    fireEvent.drop(panel, dropData("name"));
    expect(onGroupByChange).toHaveBeenCalledTimes(2);
    fireEvent.click(panel.querySelectorAll(".MuiChip-deleteIcon")[0]);
    expect(onGroupByChange).toHaveBeenLastCalledWith(["name"]);
  });

  it("ignores foreign drags, empty drops and columns that cannot be grouped", () => {
    const onGroupByChange = jest.fn();
    const cols: GridColumn<Row>[] = [
      { field: "name", headerText: "Name", width: 160 },
      { field: "team", headerText: "Team", width: 100, allowGrouping: false },
    ];
    mount(features, { onGroupByChange }, cols);
    const panel = screen.getByRole("region", { name: "Group by" });
    fireEvent.dragOver(panel, {
      dataTransfer: {
        types: ["text/plain"],
        getData: () => "",
        dropEffect: "none",
      },
    });
    expect(panel).not.toHaveClass("rtg__group-panel--over");
    fireEvent.drop(panel, dropData(""));
    fireEvent.drop(panel, dropData("team"));
    expect(onGroupByChange).not.toHaveBeenCalled();
  });

  it("labels chips with the column header, falling back to the field", () => {
    mount(features, { defaultGroupBy: ["team", "ghost"] });
    const panel = screen.getByRole("region", { name: "Group by" });
    expect(panel).toHaveTextContent("Team");
    expect(panel).toHaveTextContent("ghost");
  });
});
