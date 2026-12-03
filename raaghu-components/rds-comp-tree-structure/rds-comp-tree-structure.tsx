import { forwardRef, useCallback, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import "./rds-comp-tree-structure.scss";
import { joinClassNames } from "../../raaghu-elements/shared/utils/styling-props";
import * as FileType from './fileTypeIcons';
import { TreeNodeRow as DirectTreeNodeRow } from './TreeNodeRow';
import { 
  TreeLevel,
  type RdsCompTreeStructureProps,
} from './tree-structure-types';
import { type TreeNode } from './tree-structure-types';

export { TreeLevel, NodeState, IconType, type RdsCompTreeStructureProps } from './tree-structure-types';

const RdsCompTreeStructure = forwardRef<HTMLDivElement, RdsCompTreeStructureProps>(function RdsCompTreeStructure(props, ref) {
  const ResolvedTreeNodeRow = DirectTreeNodeRow ?? (FileType as any).TreeNodeRow ?? (FileType as any).default?.TreeNodeRow;
  const [expandedNodeIds, setExpandedNodeIds] = useState<number[]>(() =>
    props.showCollapsed ? FileType.getAllNodeIds(props.treeData ?? []) : []
  );
  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);
  const [internalCheckedNodeIds, setCheckedNodeIds] = useState<number[]>([]);
  const checkedNodeIds = props.checkedNodes ?? internalCheckedNodeIds;

  const handleNodeClick = useCallback((id: number) => {
    setExpandedNodeIds((prevExpandedNodeIds) =>
      prevExpandedNodeIds.includes(id)
        ? prevExpandedNodeIds.filter((nodeId) => nodeId !== id)
        : [...prevExpandedNodeIds, id]
    );
  }, []);

  const handleCheckboxClick = useCallback((id: number) => {

    if (!props.checkedNodes) {
      setCheckedNodeIds((prevCheckedNodeIds) =>
        prevCheckedNodeIds.includes(id)
          ? prevCheckedNodeIds.filter((nodeId) => nodeId !== id)
          : [...prevCheckedNodeIds, id]
      );
    }
  }, [props.checkedNodes]);

  const getMaxLevelFromEnum = useCallback((level?: TreeLevel): number => {
    if (!level) return 1;
    
    switch (level) {
      case TreeLevel.Level1:
        return 1;
      case TreeLevel.Level2:
        return 2;
      case TreeLevel.Level3:
        return 3;
      case TreeLevel.Level4:
        return 4;
      default:
        return 1;
    }
  }, []);

  const maxLevel = useMemo(() => getMaxLevelFromEnum(props.level), [getMaxLevelFromEnum, props.level]);
  return (
    <Box ref={ref} role="tree" className={joinClassNames("rds-comp-tree-structure", props.className)} sx={props.sx} style={props.style}>
      {props.treeData?.map((node: TreeNode) => (
        <ResolvedTreeNodeRow
          key={node.id}
          node={node}
          level={1}
          maxLevel={maxLevel}
          props={{...props, checkedNodes: checkedNodeIds}}
          expandedNodeIds={expandedNodeIds}
          hoveredNodeId={hoveredNodeId}
          setHoveredNodeId={setHoveredNodeId}
          onNodeClick={handleNodeClick}
          onCheckboxClick={handleCheckboxClick}
        />
      ))}
    </Box>
  );
});

RdsCompTreeStructure.displayName = "RdsCompTreeStructure";
export default RdsCompTreeStructure;