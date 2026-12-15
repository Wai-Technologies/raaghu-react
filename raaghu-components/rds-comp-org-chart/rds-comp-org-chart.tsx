import {
  memo,
  useCallback,
  useMemo,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
} from 'react';
import clsx from 'clsx';
import RdsAvatar from '../../raaghu-elements/rds-avatar/rds-avatar';
import RdsBox, { type RdsBoxProps } from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-org-chart.scss';

export interface RdsCompOrgChartNodeData {
  image?: string;
  name?: string;
  title?: string;
  [key: string]: unknown;
}

export interface RdsCompOrgChartNode {
  key?: string;
  label: string;
  data?: RdsCompOrgChartNodeData;
  children?: RdsCompOrgChartNode[];
  selectable?: boolean;
}

export type RdsCompOrgChartSelectionMode = 'single' | 'multiple';

export interface RdsCompOrgChartSelectionChangeEvent {
  originalEvent: SyntheticEvent;
  value: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null;
}

export interface RdsCompOrgChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  value?: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null;
  selectionMode?: RdsCompOrgChartSelectionMode;
  selection?: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null;
  onSelectionChange?: (event: RdsCompOrgChartSelectionChangeEvent) => void;
  nodeTemplate?: (node: RdsCompOrgChartNode) => ReactNode;
  collapsible?: boolean;
  collapsedKeys?: Record<string, boolean>;
  onCollapsedChange?: (collapsedKeys: Record<string, boolean>) => void;
  sx?: RdsBoxProps['sx'];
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

const DefaultNodeContent = memo(({ node }: { node: RdsCompOrgChartNode }) => {
  const name = node.data?.name ?? node.label;
  const title = typeof node.data?.title === 'string' ? node.data.title : undefined;
  const image = typeof node.data?.image === 'string' ? node.data.image : undefined;

  return (
    <RdsBox className="rds-comp-org-chart__card">
      <RdsAvatar src={image} alt={name} size="small">
        {!image ? initialsFrom(name) : null}
      </RdsAvatar>
      <RdsBox className="rds-comp-org-chart__meta">
        <RdsTypography variant="subtitle2" component="span">
          {name}
        </RdsTypography>
        {title ? (
          <RdsTypography variant="caption" component="span" color="text.secondary">
            {title}
          </RdsTypography>
        ) : null}
      </RdsBox>
    </RdsBox>
  );
});
DefaultNodeContent.displayName = 'RdsCompOrgChartDefaultNodeContent';

interface OrgBranchProps {
  node: RdsCompOrgChartNode;
  path: string;
  isRoot?: boolean;
  selectionMode?: RdsCompOrgChartSelectionMode;
  selection?: RdsCompOrgChartNode | RdsCompOrgChartNode[] | null;
  onSelect: (event: SyntheticEvent, node: RdsCompOrgChartNode) => void;
  nodeTemplate?: (node: RdsCompOrgChartNode) => ReactNode;
  collapsible: boolean;
  collapsedKeys: Record<string, boolean>;
  onToggleCollapse: (event: SyntheticEvent, key: string) => void;
}

const OrgBranch = memo(({
  node,
  path,
  isRoot = false,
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
  const content = nodeTemplate ? nodeTemplate(node) : <DefaultNodeContent node={node} />;

  return (
    <RdsBox
      className={clsx(
        'rds-comp-org-chart__branch',
        !isRoot && 'rds-comp-org-chart__branch--c',
      )}
    >
      {!isRoot && <RdsBox className="rds-comp-org-chart__line" aria-hidden />}

      <RdsBox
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
          <RdsButton
            type="button"
            variant="transparent"
            size="small"
            textCase="unset"
            className="rds-comp-org-chart__toggle"
            aria-expanded={!collapsed}
            aria-label={collapsed ? `Expand ${node.label}` : `Collapse ${node.label}`}
            onClick={(event) => {
              event.stopPropagation();
              onToggleCollapse(event, key);
            }}
          >
            {collapsed ? '+' : '−'}
          </RdsButton>
        )}
      </RdsBox>

      {showChildren && (
        <>
          <RdsBox className="rds-comp-org-chart__line" aria-hidden />
          <RdsBox className="rds-comp-org-chart__children">
            {children.map((child, index) => (
              <OrgBranch
                key={nodeKey(child, `${path}-${index}`)}
                node={child}
                path={`${path}-${index}`}
                selectionMode={selectionMode}
                selection={selection}
                onSelect={onSelect}
                nodeTemplate={nodeTemplate}
                collapsible={collapsible}
                collapsedKeys={collapsedKeys}
                onToggleCollapse={onToggleCollapse}
              />
            ))}
          </RdsBox>
        </>
      )}
    </RdsBox>
  );
});
OrgBranch.displayName = 'RdsCompOrgChartBranch';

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
  const roots = useMemo(() => toRoots(value), [value]);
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
      const next = exists
        ? current.filter((item) => !sameNode(item, node))
        : [...current, node];
      onSelectionChange({ originalEvent: event, value: next });
    },
    [selectionMode, selection, onSelectionChange],
  );

  return (
    <RdsBox {...rest} ref={ref} className={clsx('rds-comp-org-chart', className)} sx={sx}>
      <RdsBox className="rds-comp-org-chart__tree">
        {roots.map((root, index) => (
          <OrgBranch
            key={nodeKey(root, String(index))}
            node={root}
            path={String(index)}
            isRoot
            selectionMode={selectionMode}
            selection={selection}
            onSelect={handleSelect}
            nodeTemplate={nodeTemplate}
            collapsible={collapsible}
            collapsedKeys={collapsedKeys}
            onToggleCollapse={handleToggleCollapse}
          />
        ))}
      </RdsBox>
      {roots.length === 0 && (
        <RdsTypography
          variant="body2"
          color="text.secondary"
          className="rds-comp-org-chart__empty"
        >
          No organization data
        </RdsTypography>
      )}
    </RdsBox>
  );
};

RdsCompOrgChart.displayName = 'RdsCompOrgChart';

export default RdsCompOrgChart;
