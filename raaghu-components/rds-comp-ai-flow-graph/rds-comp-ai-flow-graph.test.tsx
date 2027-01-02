import { fireEvent, render, screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import '@testing-library/jest-dom';
import RdsCompAiFlowGraph, { type RdsAiFlowConnection, type RdsAiFlowNode } from './rds-comp-ai-flow-graph';

const nodes: RdsAiFlowNode[] = [
  { id: 'a', label: 'Start', status: 'done' },
  { id: 'b', label: 'Left', status: 'running' },
  { id: 'c', label: 'Right', status: 'failed', detail: 'Timed out' },
  { id: 'd', label: 'Join' },
];

const connections: RdsAiFlowConnection[] = [
  { from: 'a', to: 'b' },
  { from: 'a', to: 'c' },
  { from: 'b', to: 'd' },
  { from: 'c', to: 'd' },
];

const items = () => within(screen.getByRole('list', { name: 'Build' })).getAllByRole('listitem');

describe('RdsCompAiFlowGraph', () => {
  it('lists every step with its state as text', () => {
    render(<RdsCompAiFlowGraph title="Build" nodes={nodes} connections={connections} />);
    expect(items()).toHaveLength(4);
    expect(items()[0]).toHaveTextContent('StartDone');
    expect(items()[1]).toHaveTextContent('Running');
    expect(items()[2]).toHaveTextContent('Failed · Timed out');
    expect(items()[3]).toHaveTextContent('Waiting');
  });

  it('tells screen readers which steps come next', () => {
    render(<RdsCompAiFlowGraph title="Build" nodes={nodes} connections={connections} />);
    expect(items()[0]).toHaveTextContent('Next: Left, Right');
    expect(items()[3]).toHaveTextContent('Last step');
  });

  it('places nodes in columns that follow the connections', () => {
    render(<RdsCompAiFlowGraph title="Build" nodes={nodes} connections={connections} />);
    expect(items().map((item) => item.style.gridColumn)).toEqual(['1', '2', '2', '3']);
    expect(items()[3].style.gridRow).toBe('2 / span 2');
  });

  it('ignores unknown ids and loops', () => {
    render(
      <RdsCompAiFlowGraph
        title="Build"
        nodes={nodes.slice(0, 2)}
        connections={[
          { from: 'a', to: 'b' },
          { from: 'b', to: 'a' },
          { from: 'a', to: 'zz' },
        ]}
      />,
    );
    expect(items()).toHaveLength(2);
  });

  it('draws one line per connection', () => {
    const { container } = render(<RdsCompAiFlowGraph title="Build" nodes={nodes} connections={connections} />);
    expect(container.querySelectorAll('.rds-comp-ai-flow-graph__edge')).toHaveLength(4);
    expect(container.querySelector('.rds-comp-ai-flow-graph__edge--failed')).toBeInTheDocument();
  });

  it('calls onNodeClick with the node', () => {
    const onNodeClick = jest.fn();
    render(<RdsCompAiFlowGraph title="Build" nodes={nodes} connections={connections} onNodeClick={onNodeClick} />);
    fireEvent.click(screen.getByRole('button', { name: /^Right/ }));
    expect(onNodeClick).toHaveBeenCalledWith(nodes[2]);
  });

  it('has no buttons without onNodeClick and a focusable scroll area', () => {
    render(<RdsCompAiFlowGraph nodes={nodes} connections={connections} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Flow graph' })).toHaveAttribute('tabindex', '0');
  });

  it('uses labels and forwards root props', () => {
    render(
      <RdsCompAiFlowGraph
        nodes={nodes}
        connections={connections}
        labels={{ graph: 'Ablauf', done: 'Fertig' }}
        className="extra"
        data-testid="root"
      />,
    );
    expect(screen.getByRole('list', { name: 'Ablauf' })).toHaveTextContent('Fertig');
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-flow-graph', 'extra');
  });

  it('has no accessibility violations', async () => {
    const { container, rerender } = render(<RdsCompAiFlowGraph title="Build" nodes={nodes} connections={connections} />);
    expect(await axe(container)).toHaveNoViolations();
    rerender(<RdsCompAiFlowGraph title="Build" nodes={nodes} connections={connections} onNodeClick={jest.fn()} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
