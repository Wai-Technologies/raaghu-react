/** Field of the built-in drag-handle column (rowDragFeature). */
export const DRAG_COLUMN_FIELD = '__rtgDrag';

export const cellId = (prefix: string, rowKey: string, field: string) =>
  `${prefix}-${encodeURIComponent(rowKey)}-${encodeURIComponent(field)}`;
