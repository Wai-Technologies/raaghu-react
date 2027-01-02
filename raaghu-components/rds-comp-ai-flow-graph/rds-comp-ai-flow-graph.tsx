import { useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsProgress from '../../raaghu-elements/rds-progress/rds-progress';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-flow-graph.scss';

export type RdsAiFlowNodeStatus = 'waiting' | 'running' | 'done' | 'failed';

export interface RdsAiFlowNode {
  id: string;
  label: string;
  status?: RdsAiFlowNodeStatus;
  detail?: string;
}

export interface RdsAiFlowConnection {
  from: string;
  to: string;
}

export interface RdsCompAiFlowGraphLabels {
  graph: string;
  waiting: string;
  running: string;
  done: string;
  failed: string;
  next: string;
  end: string;
}

export interface RdsCompAiFlowGraphProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title'> {
  nodes: RdsAiFlowNode[];
  connections?: RdsAiFlowConnection[];
  title?: string;
  onNodeClick?: (node: RdsAiFlowNode) => void;
  labels?: Partial<RdsCompAiFlowGraphLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiFlowGraphLabels = {
  graph: 'Flow graph',
  waiting: 'Waiting',
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
  next: 'Next',
  end: 'Last step',
};

const B = 'rds-comp-ai-flow-graph';

const StatusIcon = ({ status }: { status: RdsAiFlowNodeStatus }) => {
  if (status === 'done') return <CheckCircleIcon className={`${B}__icon`} aria-hidden="true" />;
  if (status === 'failed') return <CancelIcon className={`${B}__icon`} aria-hidden="true" />;
  if (status === 'running') return <RdsProgress shape="circular" size={16} thickness={5} className={`${B}__icon`} aria-hidden="true" />;
  return <RadioButtonUncheckedIcon className={`${B}__icon`} aria-hidden="true" />;
};

const layout = (nodes: RdsAiFlowNode[], connections: RdsAiFlowConnection[]) => {
  const ids = new Set(nodes.map((node) => node.id));
  const links = connections.filter((link) => ids.has(link.from) && ids.has(link.to) && link.from !== link.to);
  const column = new Map(nodes.map((node) => [node.id, 0]));
  for (let pass = 0; pass < nodes.length; pass += 1) {
    let changed = false;
    links.forEach(({ from, to }) => {
      const next = (column.get(from) ?? 0) + 1;
      if (next > (column.get(to) ?? 0) && next < nodes.length) {
        column.set(to, next);
        changed = true;
      }
    });
    if (!changed) break;
  }
  const columns: RdsAiFlowNode[][] = [];
  nodes.forEach((node) => {
    const index = column.get(node.id) ?? 0;
    (columns[index] ??= []).push(node);
  });
  const filled = columns.filter(Boolean);
  const rows = Math.max(1, ...filled.map((list) => list.length));
  const placed = filled.flatMap((list, col) =>
    list.map((node, row) => ({ node, col: col + 1, row: rows - list.length + row * 2 + 1 })),
  );
  return { links, placed };
};

interface Edge {
  key: string;
  d: string;
  status: RdsAiFlowNodeStatus;
}

const RdsCompAiFlowGraph = ({
  nodes,
  connections = [],
  title,
  onNodeClick,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiFlowGraphProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const { links, placed } = useMemo(() => layout(nodes, connections), [nodes, connections]);
  const listRef = useRef<HTMLOListElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLElement>());
  const [edges, setEdges] = useState<Edge[]>([]);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const draw = () => {
      setSize({ width: list.offsetLeft + list.scrollWidth, height: list.offsetTop + list.scrollHeight });
      setEdges(
        links.flatMap(({ from, to }) => {
          const a = nodeRefs.current.get(from);
          const b = nodeRefs.current.get(to);
          if (!a || !b) return [];
          const x1 = a.offsetLeft + a.offsetWidth;
          const y1 = a.offsetTop + a.offsetHeight / 2;
          const x2 = b.offsetLeft;
          const y2 = b.offsetTop + b.offsetHeight / 2;
          const bend = Math.max((x2 - x1) / 2, 0);
          const target = nodes.find((node) => node.id === to);
          return [{ key: `${from}-${to}`, d: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`, status: target?.status ?? 'waiting' }];
        }),
      );
    };
    draw();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(draw);
    observer.observe(list);
    return () => observer.disconnect();
  }, [links, nodes]);

  const nextOf = (id: string) =>
    links
      .filter((link) => link.from === id)
      .map((link) => nodes.find((node) => node.id === link.to)?.label)
      .filter(Boolean)
      .join(', ');

  const content = (node: RdsAiFlowNode, status: RdsAiFlowNodeStatus): ReactNode => {
    const next = nextOf(node.id);
    return (
      <>
        <StatusIcon status={status} />
        <span className={`${B}__body`}>
          <span className={`${B}__label`}>{node.label}</span>
          <span className={`${B}__status`}>
            {labels[status]}
            {node.detail && ` · ${node.detail}`}
          </span>
          <span className={`${B}__hidden`}>{next ? `. ${labels.next}: ${next}` : `. ${labels.end}`}</span>
        </span>
      </>
    );
  };

  return (
    <RdsBox {...rest} className={clsx(B, className)}>
      {title && (
        <RdsTypography component="h3" className={`${B}__title`}>
          {title}
        </RdsTypography>
      )}
      <RdsBox className={`${B}__viewport`} role="region" tabIndex={0} aria-label={title ?? labels.graph}>
        <ol ref={listRef} className={`${B}__list`} aria-label={title ?? labels.graph}>
          {placed.map(({ node, col, row }) => {
            const status = node.status ?? 'waiting';
            const nodeClass = clsx(`${B}__node`, `${B}__node--${status}`);
            const setRef = (el: HTMLElement | null) => {
              if (el) nodeRefs.current.set(node.id, el);
              else nodeRefs.current.delete(node.id);
            };
            return (
              <li key={node.id} ref={setRef} className={`${B}__item`} style={{ gridColumn: `${col}`, gridRow: `${row} / span 2` }}>
                {onNodeClick ? (
                  <RdsButton variant="transparent" textCase="unset" className={nodeClass} onClick={() => onNodeClick(node)}>
                    {content(node, status)}
                  </RdsButton>
                ) : (
                  <RdsBox className={nodeClass}>{content(node, status)}</RdsBox>
                )}
              </li>
            );
          })}
        </ol>
        <svg className={`${B}__edges`} width={size.width} height={size.height} aria-hidden="true" focusable="false">
          {edges.map((edge) => (
            <path key={edge.key} d={edge.d} className={clsx(`${B}__edge`, `${B}__edge--${edge.status}`)} />
          ))}
        </svg>
      </RdsBox>
    </RdsBox>
  );
};

RdsCompAiFlowGraph.displayName = 'RdsCompAiFlowGraph';
export default RdsCompAiFlowGraph;
