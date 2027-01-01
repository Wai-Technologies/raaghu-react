import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiFileTree from './rds-comp-ai-file-tree';

const FILES = [
  { path: 'src/core/a.ts', added: 12, removed: 1 },
  { path: 'src/core/b.ts', added: 1 },
  { path: 'src/ui/c.tsx', removed: 3 },
  { path: 'README.md' },
];

describe('RdsCompAiFileTree', () => {
  it('shows the file count and totals', () => {
    const { container } = render(<RdsCompAiFileTree files={FILES} />);
    const header = container.querySelector('.rds-comp-ai-file-tree__header');
    expect(header).toHaveTextContent('4 files changed');
    expect(header).toHaveTextContent('+13 13 lines added');
    expect(header).toHaveTextContent('-4 4 lines removed');
  });

  it('groups files into nested folder lists', () => {
    render(<RdsCompAiFileTree files={FILES} />);
    expect(screen.getByRole('list', { name: '4 files changed' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'src' })).toContainElement(screen.getByRole('list', { name: 'core' }));
    expect(screen.getByRole('list', { name: 'ui' })).toHaveTextContent('c.tsx');
  });

  it('joins folders that only hold one folder and hides zero counts', () => {
    render(<RdsCompAiFileTree files={[{ path: 'packages/core/src/a.ts', added: 1 }]} />);
    const list = screen.getByRole('list', { name: 'packages/core/src' });
    expect(list).toHaveTextContent('1 line added');
    expect(list).not.toHaveTextContent('removed');
  });

  it('is clickable only with onFileClick', () => {
    const onFileClick = jest.fn();
    const { rerender } = render(<RdsCompAiFileTree files={FILES} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<RdsCompAiFileTree files={FILES} onFileClick={onFileClick} />);
    fireEvent.click(screen.getByRole('button', { name: /a\.ts 12 lines added 1 line removed/ }));
    expect(onFileClick).toHaveBeenCalledWith('src/core/a.ts');
  });

  it('keeps the full file name available', () => {
    render(<RdsCompAiFileTree files={FILES} />);
    expect(screen.getByTitle('README.md')).toBeInTheDocument();
  });

  it('forwards root props', () => {
    const { container } = render(<RdsCompAiFileTree files={[]} className="extra" id="root" />);
    expect(container.firstChild).toHaveClass('rds-comp-ai-file-tree', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
    expect(container).toHaveTextContent('0 files changed');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiFileTree files={FILES} onFileClick={() => {}} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
