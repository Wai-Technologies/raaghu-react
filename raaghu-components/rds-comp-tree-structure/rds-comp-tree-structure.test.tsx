import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompTreeStructure, { TreeLevel, IconType } from './rds-comp-tree-structure';

jest.mock('./rds-comp-tree-structure.scss', () => ({}));
jest.mock('./fileTypeIcons', () => ({
  fileTypeIcons: {},
  getFileIcon: jest.fn(() => null),
  TreeLevel: { Level1: 'Level1', Level2: 'Level2', Level3: 'Level3', Level4: 'Level4' },
  NodeState: { Default: 'Default', Hover: 'Hover', Selected: 'Selected' },
  IconType: { Circle: 'Circle', Folder: 'Folder' },
  getAllNodeIds: (nodes: any[]) => nodes.map((n: any) => n.id),
  TreeNode: ({ node }: any) => <div data-testid="tree-node">{node?.name}</div>,
}), { virtual: false });
jest.mock('../../raaghu-elements/rds-checkbox/rds-checkbox', () => ({
  __esModule: true,
  default: ({ checked, status, onChange }: any) => (
    <input type="checkbox" checked={checked ?? status === 'checked'} onChange={onChange} data-testid="rds-checkbox" />
  ),
}));
jest.mock('@mui/icons-material/ChevronRight', () => ({ __esModule: true, default: () => <span data-testid="chevron-right" /> }));
jest.mock('@mui/icons-material/Folder', () => ({ __esModule: true, default: () => <span data-testid="folder-icon" /> }));
jest.mock('@mui/icons-material/Add', () => ({ __esModule: true, default: () => <span data-testid="add-icon" /> }));
jest.mock('@mui/icons-material/Edit', () => ({ __esModule: true, default: () => <span data-testid="edit-icon" /> }));
jest.mock('@mui/icons-material/Delete', () => ({ __esModule: true, default: () => <span data-testid="delete-icon" /> }));
jest.mock('@mui/icons-material/OpenWith', () => ({ __esModule: true, default: () => <span data-testid="open-with-icon" /> }));
jest.mock('../../raaghu-react-themes/tokens/design-tokens', () => ({ fileTypeIconColors: {} }));

const sampleTreeData = [
  {
    id: 1,
    name: 'Root Folder',
    children: [
      { id: 2, name: 'Child File.ts' },
      { id: 3, name: 'Another File.tsx' },
    ],
  },
  { id: 4, name: 'Second Root' },
];

describe('RdsCompTreeStructure', () => {
  describe('Basic Rendering', () => {
    it('renders without crashing', () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} />
      );
      expect(container).toBeInTheDocument();
    });

    it('renders the tree container', () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} />
      );
      expect(container.querySelector('.rds-comp-tree-structure')).toBeInTheDocument();
    });

    it('renders with empty treeData', () => {
      const { container } = render(<RdsCompTreeStructure treeData={[]} />);
      expect(container.querySelector('.rds-comp-tree-structure')).toBeInTheDocument();
    });
  });

  describe('Expand/Collapse', () => {
    it('renders with showCollapsed true (all expanded)', () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} showCollapsed />
      );
      expect(container.querySelector('.rds-comp-tree-structure')).toBeInTheDocument();
    });

    it('renders with showCollapsed false (all collapsed)', () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} showCollapsed={false} />
      );
      expect(container.querySelector('.rds-comp-tree-structure')).toBeInTheDocument();
    });
  });

  describe('Level Prop', () => {
    it('renders with Level1', () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} level={TreeLevel.Level1} />
      );
      expect(container.querySelector('.rds-comp-tree-structure')).toBeInTheDocument();
    });

    it('renders with Level2', () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} level={TreeLevel.Level2} />
      );
      expect(container.querySelector('.rds-comp-tree-structure')).toBeInTheDocument();
    });
  });

  describe('Checked Nodes', () => {
    it('accepts checkedNodes prop', () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} checkedNodes={[1, 2]} />
      );
      expect(container.querySelector('.rds-comp-tree-structure')).toBeInTheDocument();
    });
  });

  describe('Controlled checkedNodes (CMP-04)', () => {
    it('follows checkedNodes prop changes', () => {
      const { rerender } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} showCheckbox checkedNodes={[1]} />
      );
      const boxes = () => screen.getAllByTestId('rds-checkbox') as HTMLInputElement[];
      expect(boxes().map((b) => b.checked)).toEqual([true, false]);
      rerender(<RdsCompTreeStructure treeData={sampleTreeData} showCheckbox checkedNodes={[4]} />);
      expect(boxes().map((b) => b.checked)).toEqual([false, true]);
    });
  });

  describe('Accessibility', () => {
    it('has no axe accessibility violations', async () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('Tree semantics (A11Y-20)', () => {
    it('exposes tree roles, aria-expanded and a checkbox label', () => {
      const { container } = render(
        <RdsCompTreeStructure treeData={sampleTreeData} showChewron showCheckbox level={TreeLevel.Level2} />
      );
      expect(container.querySelector('[role="tree"]')).toBeInTheDocument();
      expect(container.querySelectorAll('[role="treeitem"]').length).toBeGreaterThan(0);
      const toggle = container.querySelector('button[aria-label="Toggle node"]') as HTMLElement;
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });
  });

});
