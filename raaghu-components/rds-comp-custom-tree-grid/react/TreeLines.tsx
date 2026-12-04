/**
 * Tree connector lines (│ ├ └ and the drop under an expanded parent), drawn from the grid's
 * per-row tree data so they line up across rows.
 *
 * The grid draws them in the tree column with `treeLines`. To draw them elsewhere (e.g. the
 * Bowler's rail between the level pill and the chevron), render
 * `<TreeLines {...ctx} step={20} origin={5} />` inside a `position: relative` box that spans the
 * row's height; `ctx` is the cell context (`depth`, `isLastSibling`, `treeGuides`, `expanded`,
 * `hasChildren`).
 *
 * Geometry: level `i` has its vertical line at `origin + i * step` (px from the box's start
 * edge). Make `origin` the centre of the expand toggle at level 0 and `step` the indent per
 * level, so a parent's toggle sits right above its children's lines.
 */
import type { ReactElement } from 'react';

export interface TreeLinesProps {
  depth: number;
  /** `ctx.isLastSibling`: └ instead of ├. */
  isLastSibling: boolean;
  /** `ctx.treeGuides`: bit i = a line passes through at level i. */
  treeGuides: number;
  /** Expanded parent: draw the drop from its toggle down to its first child. */
  expanded?: boolean;
  hasChildren?: boolean;
  /** px per level (default 16, the grid's indent). */
  step?: number;
  /** px from the box start to the level-0 line (default 10: centre of a 20px toggle). */
  origin?: number | string;
  /** Leaves: extend the elbow this far past their own level (px, default 8). */
  leafReach?: number;
  variant?: 'dashed' | 'solid';
  className?: string;
}

const px = (v: number | string) => (typeof v === 'number' ? `${v}px` : v);

// million-ignore
export function TreeLines({
  depth,
  isLastSibling,
  treeGuides,
  expanded = false,
  hasChildren = false,
  step = 16,
  origin = 10,
  leafReach = 8,
  variant = 'dashed',
  className,
}: TreeLinesProps) {
  const at = (level: number) => `calc(${px(origin)} + ${level * step}px)`;
  const lines: ReactElement[] = [];
  // Pass-through lines of ancestors that have more children below.
  for (let i = 0; i < depth - 1 && i < 31; i++) {
    if ((treeGuides >> i) & 1) {
      lines.push(
        <span key={`p${i}`} className="rtg-tree-lines__v" style={{ insetInlineStart: at(i) }} />
      );
    }
  }
  if (depth > 0) {
    const elbow = depth - 1;
    lines.push(
      <span
        key="ev"
        className={`rtg-tree-lines__v${isLastSibling ? ' rtg-tree-lines__v--half' : ''}`}
        style={{ insetInlineStart: at(elbow) }}
      />,
      <span
        key="eh"
        className="rtg-tree-lines__h"
        style={{
          insetInlineStart: at(elbow),
          // Parents: up to their own toggle; leaves: a little further, towards the content.
          width: hasChildren ? `calc(${step}px - ${px(origin)})` : `${step + leafReach}px`,
        }}
      />
    );
  }
  if (expanded && hasChildren) {
    lines.push(
      <span key="d" className="rtg-tree-lines__drop" style={{ insetInlineStart: at(depth) }} />
    );
  }
  if (!lines.length) return null;
  return (
    <span
      className={['rtg-tree-lines', `rtg-tree-lines--${variant}`, className]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      {lines}
    </span>
  );
}

export default TreeLines;
