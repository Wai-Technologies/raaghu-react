import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import RdsCompAppShellItem from './rds-comp-app-shell-item';

jest.mock('./rds-comp-app-shell.scss', () => ({}));

describe('RdsCompAppShellItem', () => {
  it('renders title and children', () => {
    render(<RdsCompAppShellItem title="T">Body</RdsCompAppShellItem>);
    expect(screen.getByText('T')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('accepts className, style and ref', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(
      <RdsCompAppShellItem ref={ref} title="T" className="extra" style={{ color: 'red' }} sx={{ margin: '4px' }}>
        Body
      </RdsCompAppShellItem>
    );
    expect(ref.current).toHaveClass('rds-comp-app-shell-item', 'extra');
    expect(ref.current).toHaveStyle({ color: 'red' });
  });
});
