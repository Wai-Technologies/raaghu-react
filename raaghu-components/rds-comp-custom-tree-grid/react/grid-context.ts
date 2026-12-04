/**
 * Contexts for built-in cells that must update without re-rendering every row: only the cells
 * that read a context re-render when it changes (rows stay memoized).
 */
import { createContext, useContext } from 'react';
import type { CheckState } from '../core/hierarchy-select';
import type { RowKey } from '../core/types';
import type { EditActions } from './editing/useEditing';

export interface GridEditContextValue {
  actions: EditActions | null;
  editingRowKey: RowKey | null;
  saving: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export const GridEditContext = createContext<GridEditContextValue>({
  actions: null,
  editingRowKey: null,
  saving: false,
  canEdit: false,
  canDelete: false,
});
export const useGridEdit = () => useContext(GridEditContext);

export interface GridCheckboxContextValue {
  stateOf: (key: RowKey) => CheckState;
  toggle: (key: RowKey, checked: boolean) => void;
  allState: CheckState;
  toggleAll: (checked: boolean) => void;
}

export const GridCheckboxContext = createContext<GridCheckboxContextValue | null>(null);
export const useGridCheckbox = () => useContext(GridCheckboxContext);
