import {
  useCallback,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
} from 'react';
import { Box, type SxProps, type Theme } from '@mui/material';
import clsx from 'clsx';
import RdsAvatar from '../../raaghu-elements/rds-avatar/rds-avatar';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-org-chart.scss';

export interface RdsCompOrgChartNodeData {
  /** Avatar image URL. */
  image?: string;
  /** Display name (falls back to `label`). */
  name?: string;
  /** Job title under the name. */
  title?: string;
  [key: string]: unknown;
}

export interface RdsCompOrgChartNode {
  /** Stable id for selection and collapse. */
  key?: string;
  /** Node label. */
  label: string;
  /** Extra fields for the default or custom template. */
  data?: RdsCompOrgChartNodeData;
  /** Child nodes. */
  children?: RdsCompOrgChartNode[];
  /** When `false`, the node cannot be selected. @default true */
  selectable?: boolean;
}

export type RdsCompOrgChartSelectionMode = 'single' | 'multiple';

export interface RdsCompOrgChartSelectionChangeEvent {
  originalEvent: SyntheticEvent;
  value: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null;
}

export interface RdsCompOrgChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Hierarchical data (single root or list of roots). */
  value?: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null;
  /** Selection behavior. Omit to disable selection. */
  selectionMode?: RdsCompOrgChartSelectionMode;
  /** Controlled selection. */
  selection?: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null;
  /** Fires when selection changes. */
  onSelectionChange?: (event: RdsCompOrgChartSelectionChangeEvent) => void;
  /** Custom node renderer. Defaults to avatar + name + title. */
  nodeTemplate?: (node: RdsCompOrgChartNode) => ReactNode;
  /** Show expand/collapse for nodes with children. @default false */
  collapsible?: boolean;
  /** Controlled collapsed map (`key → true` means collapsed). */
  collapsedKeys?: Record<string, boolean>;
  /** Fires when a node is expanded or collapsed. */
  onCollapsedChange?: (collapsedKeys: Record<string, boolean>) => void;
  /** MUI system styles on the root. */
  sx?: SxProps<Theme>;
  /** Ref to the root element. */
  ref?: Ref<HTMLDivElement>;
}

const toRoots = (
  value: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null | undefined,
): RdsCompOrgChartNode[] => {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
};

const nodeKey = (node: RdsCompOrgChartNode, path: string): string =>
  node.key != null && String(node.key).length > 0 ? String(node.key) : path;

const sameNode = (a: RdsCompOrgChartNode, b: RdsCompOrgChartNode): boolean => {
  if (a.key != null && b.key != null) return String(a.key) === String(b.key);
  return a === b;
};

const isSelectedNode = (
  selection: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null | undefined,
  node: RdsCompOrgChartNode,
): boolean => {
  if (selection == null) return false;
  if (Array.isArray(selection)) return selection.some((item) => sameNode(item, node));
  return sameNode(selection, node);
};

const initialsFrom = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const DefaultNodeContent = ({ node }: { node: RdsCompOrgChartNode }) => {
  const name = node.data?.name ?? node.label;
  const title = typeof node.data?.title === 'string' ? node.data.title : undefined;
  const image = typeof node.data?.image === 'string' ? node.data.image : undefined;

  return (
    <Box className="rds-comp-org-chart__card">
      <RdsAvatar src={image} alt={name} size="small">
        {!image ? initialsFrom(name) : null}
      </RdsAvatar>
      <Box className="rds-comp-org-chart__card-text">
        <RdsTypography variant="subtitle2" component="span" className="rds-comp-org-chart__name">
          {name}
        </RdsTypography>
        {title ? (
          <RdsTypography variant="caption" component="span" className="rds-comp-org-chart__title">
            {title}
          </RdsTypography>
        ) : null}
      </Box>
    </Box>
  );
};

interface OrgBranchProps {
  node: RdsCompOrgChartNode;
  path: string;
  isRoot?: boolean;
  siblingIndex: number;
  siblingCount: number;
  selectionMode?: RdsCompOrgChartSelectionMode;
  selection?: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null;
  onSelect: (event: SyntheticEvent, node: RdsCompOrgChartNode) => void;
  nodeTemplate?: (node: RdsCompOrgChartNode) => ReactNode;
  collapsible: boolean;
  collapsedKeys: Record<string, boolean>;
  onToggleCollapse: (event: SyntheticEvent, key: string) => void;
}

const OrgBranch = ({
  node,
  path,
  isRoot = false,
  siblingIndex,
  siblingCount,
  selectionMode,
  selection,
  onSelect,
  nodeTemplate,
  collapsible,
  collapsedKeys,
  onToggleCollapse,
}: OrgBranchProps) => {
  const key = nodeKey(node, path);
  const children = node.children ?? [];
  const hasChildren = children.length > 0;
  const collapsed = !!collapsedKeys[key];
  const showChildren = hasChildren && !collapsed;
  const selectable = node.selectable !== false && selectionMode != null;
  const selected = selectable && isSelectedNode(selection, node);
  const isOnlyChild = siblingCount === 1;
  const isFirst = siblingIndex === 0;
  const isLast = siblingIndex === siblingCount - 1;

  const content = nodeTemplate ? nodeTemplate(node) : <DefaultNodeContent node={node} />;

  return (
    <Box
      className={clsx(
        'rds-comp-org-chart__branch',
        isRoot && 'rds-comp-org-chart__branch--root',
        isFirst && 'rds-comp-org-chart__branch--first',
        isLast && 'rds-comp-org-chart__branch--last',
        isOnlyChild && 'rds-comp-org-chart__branch--only',
      )}
    >
      {!isRoot && <Box className="rds-comp-org-chart__line-down" aria-hidden />}

      <Box
        className={clsx(
          'rds-comp-org-chart__node',
          selected && 'rds-comp-org-chart__node--selected',
          selectable && 'rds-comp-org-chart__node--selectable',
        )}
        role={selectable ? 'button' : undefined}
        tabIndex={selectable ? 0 : undefined}
        aria-pressed={selectable ? selected : undefined}
        onClick={selectable ? (event) => onSelect(event, node) : undefined}
        onKeyDown={
          selectable
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(event, node);
                }
              }
            : undefined
        }
      >
        {content}
        {collapsible && hasChildren && (
          <Box
            component="button"
            type="button"
            className="rds-comp-org-chart__toggle"
            aria-expanded={!collapsed}
            aria-label={collapsed ? `Expand ${node.label}` : `Collapse ${node.label}`}
            onClick={(event) => {
              event.stopPropagation();
              onToggleCollapse(event, key);
            }}
          >
            {collapsed ? '+' : '−'}
          </Box>
        )}
      </Box>

      {showChildren && (
        <>
          <Box className="rds-comp-org-chart__line-to-children" aria-hidden />
          <Box className="rds-comp-org-chart__children">
            {children.map((child, index) => (
              <OrgBranch
                key={nodeKey(child, `${path}-${index}`)}
                node={child}
                path={`${path}-${index}`}
                siblingIndex={index}
                siblingCount={children.length}
                selectionMode={selectionMode}
                selection={selection}
                onSelect={onSelect}
                nodeTemplate={nodeTemplate}
                collapsible={collapsible}
                collapsedKeys={collapsedKeys}
                onToggleCollapse={onToggleCollapse}
              />
            ))}
          </Box>
        </>
      )}
    </Box>
  );
};

const RdsCompOrgChart = ({
  value,
  selectionMode,
  selection = null,
  onSelectionChange,
  nodeTemplate,
  collapsible = false,
  collapsedKeys: collapsedKeysProp,
  onCollapsedChange,
  className,
  sx,
  ref,
  ...rest
}: RdsCompOrgChartProps) => {
  const roots = toRoots(value);
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = useState<Record<string, boolean>>({});
  const collapsedKeys = collapsedKeysProp ?? uncontrolledCollapsed;

  const handleToggleCollapse = useCallback(
    (_event: SyntheticEvent, key: string) => {
      const normalized: Record<string, boolean> = { ...collapsedKeys };
      if (normalized[key]) {
        delete normalized[key];
      } else {
        normalized[key] = true;
      }
      if (collapsedKeysProp === undefined) {
        setUncontrolledCollapsed(normalized);
      }
      onCollapsedChange?.(normalized);
    },
    [collapsedKeys, collapsedKeysProp, onCollapsedChange],
  );

  const handleSelect = useCallback(
    (event: SyntheticEvent, node: RdsCompOrgChartNode) => {
      if (!selectionMode || !onSelectionChange) return;
      if (node.selectable === false) return;

      if (selectionMode === 'single') {
        const already = isSelectedNode(selection, node);
        onSelectionChange({ originalEvent: event, value: already ? null : node });
        return;
      }

      const current = Array.isArray(selection) ? selection : selection ? [selection] : [];
      const exists = current.some((item) => sameNode(item, node));
      const next = exists ? current.filter((item) => !sameNode(item, node)) : [...current, node];
      onSelectionChange({ originalEvent: event, value: next });
    },
    [selectionMode, selection, onSelectionChange],
  );

  return (
    <Box {...rest} ref={ref} className={clsx('rds-comp-org-chart', className)} sx={sx}>
      <Box className="rds-comp-org-chart__tree">
        {roots.map((root, index) => (
          <OrgBranch
            key={nodeKey(root, String(index))}
            node={root}
            path={String(index)}
            isRoot
            siblingIndex={index}
            siblingCount={roots.length}
            selectionMode={selectionMode}
            selection={selection}
            onSelect={handleSelect}
            nodeTemplate={nodeTemplate}
            collapsible={collapsible}
            collapsedKeys={collapsedKeys}
            onToggleCollapse={handleToggleCollapse}
          />
        ))}
      </Box>
      {roots.length === 0 && (
        <RdsTypography variant="body2" className="rds-comp-org-chart__empty">
          No organization data
        </RdsTypography>
      )}
    </Box>
  );
};

RdsCompOrgChart.displayName = 'RdsCompOrgChart';

export default RdsCompOrgChart;
