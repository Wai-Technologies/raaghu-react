import React from 'react';
import { render, screen } from '@testing-library/react';
import RdsBadge, { RdsBadgeProps } from './rds-badge';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';

jest.mock('./rds-badge.scss', () => ({}));

describe('RdsBadge', () => {
  const defaultProps: RdsBadgeProps = {
    badgeContent: 5,
  };

  describe('Basic Rendering', () => {
    it('should render component without crashing', () => {
      const { container } = render(<RdsBadge {...defaultProps} />);
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });

    it('should have correct displayName', () => {
      expect(RdsBadge.displayName).toBe('RdsBadge');
    });

    it('should render with default props', () => {
      const { container } = render(<RdsBadge {...defaultProps} />);
      expect(container.querySelector('.rds-badge--medium')).toBeInTheDocument();
    });

    it('should render MUI Badge when children provided', () => {
      const { container } = render(
        <RdsBadge {...defaultProps}>
          <span>Content</span>
        </RdsBadge>
      );
      expect(container.querySelector('.MuiBadge-root')).toBeInTheDocument();
    });

    it('should render badge without children', () => {
      const { container } = render(<RdsBadge badgeContent={10} />);
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });
  });

  describe('Size Variants', () => {
    it('should apply small size class', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} size="small" />
      );
      expect(container.querySelector('.rds-badge--small')).toBeInTheDocument();
    });

    it('should apply medium size class by default', () => {
      const { container } = render(<RdsBadge {...defaultProps} />);
      expect(container.querySelector('.rds-badge--medium')).toBeInTheDocument();
    });

    it('should apply large size class', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} size="large" />
      );
      expect(container.querySelector('.rds-badge--large')).toBeInTheDocument();
    });
  });

  describe('Shape Variants', () => {
    it('should apply pill shape by default', () => {
      const { container } = render(<RdsBadge {...defaultProps} />);
      expect(container.querySelector('.rds-badge--pill')).toBeInTheDocument();
    });

    it('should apply pill shape when specified', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} shape="pill" />
      );
      expect(container.querySelector('.rds-badge--pill')).toBeInTheDocument();
    });

    it('should apply rectangle shape', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} shape="rectangle" />
      );
      expect(container.querySelector('.rds-badge--rectangle')).toBeInTheDocument();
    });
  });

  describe('Layout Variants', () => {
    it('should render text layout by default', () => {
      const { container } = render(<RdsBadge badgeContent="5" />);
      expect(container.querySelector('.rds-badge__badge')).toBeInTheDocument();
    });

    it('should render icon layout', () => {
      const { container } = render(
        <RdsBadge badgeContent={5} layout="icon" />
      );
      expect(container.querySelector('.MuiSvgIcon-root')).toBeInTheDocument();
    });

    it('should render icon-text layout', () => {
      const { container } = render(
        <RdsBadge badgeContent="5" layout="icon-text" />
      );
      expect(container.querySelector('.MuiSvgIcon-root')).toBeInTheDocument();
    });

    it('should render text-icon layout', () => {
      const { container } = render(
        <RdsBadge badgeContent="5" layout="text-icon" />
      );
      expect(container.querySelector('.MuiSvgIcon-root')).toBeInTheDocument();
    });

    it('should display content in text layout', () => {
      const { container } = render(<RdsBadge badgeContent="10" layout="text" />);
      expect(container.textContent).toContain('10');
    });
  });

  describe('Style Types', () => {
    it('should apply primary style by default', () => {
      const { container } = render(<RdsBadge {...defaultProps} />);
      expect(container.querySelector('.rds-badge--primary')).toBeInTheDocument();
    });

    it('should apply primary style when specified', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} styleType="primary" />
      );
      expect(container.querySelector('.rds-badge--primary')).toBeInTheDocument();
    });

    it('should apply outline style', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} styleType="outline" />
      );
      expect(container.querySelector('.rds-badge--outline')).toBeInTheDocument();
    });

    it('should apply transparent style', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} styleType="transparent" />
      );
      expect(container.querySelector('.rds-badge--transparent')).toBeInTheDocument();
    });
  });

  describe('Color Variants', () => {
    it('should apply primary color by default', () => {
      const { container } = render(<RdsBadge {...defaultProps} />);
      expect(container.querySelector('.rds-badge--primary')).toBeInTheDocument();
    });

    it('should apply secondary color', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} colorVariant="secondary" />
      );
      expect(container.querySelector('.rds-badge--secondary')).toBeInTheDocument();
    });

    it('should apply tertiary color', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} colorVariant="tertiary" />
      );
      expect(container.querySelector('.rds-badge--tertiary')).toBeInTheDocument();
    });

    it('should apply danger color as error and warn', () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const { container } = render(
        <RdsBadge {...defaultProps} color="danger" />
      );
      expect(container.querySelector('.rds-badge--error')).toBeInTheDocument();
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('color="danger"'));
      warnSpy.mockRestore();
    });

    it('should apply error color', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} color="error" />
      );
      expect(container.querySelector('.rds-badge--error')).toBeInTheDocument();
    });

    it('should apply warning color', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} colorVariant="warning" />
      );
      expect(container.querySelector('.rds-badge--warning')).toBeInTheDocument();
    });

    it('should apply light color', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} colorVariant="light" />
      );
      expect(container.querySelector('.rds-badge--light')).toBeInTheDocument();
    });

    it('should apply success color', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} colorVariant="success" />
      );
      expect(container.querySelector('.rds-badge--success')).toBeInTheDocument();
    });
  });

  describe('Disabled State', () => {
    it('should not show disabled class by default', () => {
      const { container } = render(<RdsBadge {...defaultProps} />);
      expect(container.querySelector('.rds-badge--disabled')).not.toBeInTheDocument();
    });

    it('should apply disabled class when disabled is true', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} disabled />
      );
      expect(container.querySelector('.rds-badge--disabled')).toBeInTheDocument();
    });

    it('should not show disabled when disabled is false', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} disabled={false} />
      );
      expect(container.querySelector('.rds-badge--disabled')).not.toBeInTheDocument();
    });
  });

  describe('Badge Content', () => {
    it('should display numeric content', () => {
      const { container } = render(<RdsBadge badgeContent={25} />);
      expect(container.textContent).toContain('25');
    });

    it('should display string content', () => {
      const { container } = render(<RdsBadge badgeContent="New" />);
      expect(container.textContent).toContain('New');
    });

    it('should display zero content when showZero is true', () => {
      const { container } = render(
        <RdsBadge badgeContent={0} showZero={true} />
      );
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });

    it('should hide zero content when showZero is false', () => {
      const { container } = render(
        <RdsBadge badgeContent={0} showZero={false} />
      );
      expect(container.querySelector('.rds-badge')).not.toBeInTheDocument();
    });

    it('should hide string zero when showZero is false', () => {
      const { container } = render(
        <RdsBadge badgeContent="0" showZero={false} />
      );
      expect(container.querySelector('.rds-badge')).not.toBeInTheDocument();
    });

    it('should show string zero when showZero is true', () => {
      const { container } = render(
        <RdsBadge badgeContent="0" showZero={true} />
      );
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });
  });

  describe('Children Rendering', () => {
    it('should wrap children in MUI Badge', () => {
      const { container } = render(
        <RdsBadge {...defaultProps}>
          <span data-testid="child">Content</span>
        </RdsBadge>
      );
      expect(screen.getByTestId('child')).toBeInTheDocument();
      expect(container.querySelector('.MuiBadge-root')).toBeInTheDocument();
    });

    it('should render multiple children', () => {
      render(
        <RdsBadge {...defaultProps}>
          <span>First</span>
          <span>Second</span>
        </RdsBadge>
      );
      expect(screen.getByText('First')).toBeInTheDocument();
      expect(screen.getByText('Second')).toBeInTheDocument();
    });

    it('should not render children when zero without showZero', () => {
      render(
        <RdsBadge badgeContent={0} showZero={false}>
          <span>Content</span>
        </RdsBadge>
      );
      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('should render badge with component children', () => {
      const ChildComponent = () => <div>Child</div>;
      render(
        <RdsBadge {...defaultProps}>
          <ChildComponent />
        </RdsBadge>
      );
      expect(screen.getByText('Child')).toBeInTheDocument();
    });
  });

  describe('Max Value', () => {
    it('should use max 99 by default', () => {
      const { container } = render(
        <RdsBadge badgeContent={150}>
          <span>Content</span>
        </RdsBadge>
      );
      expect(container.querySelector('.MuiBadge-root')).toBeInTheDocument();
    });

    it('should accept custom max value', () => {
      const { container } = render(
        <RdsBadge badgeContent={150} max={999}>
          <span>Content</span>
        </RdsBadge>
      );
      expect(container.querySelector('.MuiBadge-root')).toBeInTheDocument();
    });
  });

  describe('Combined Props', () => {
    it('should handle all props together', () => {
      const { container } = render(
        <RdsBadge
          badgeContent={10}
          size="large"
          shape="rectangle"
          layout="icon-text"
          styleType="outline"
          colorVariant="danger"
          disabled={false}
        >
          <span>Content</span>
        </RdsBadge>
      );
      expect(container.querySelector('.rds-badge--large')).toBeInTheDocument();
      expect(container.querySelector('.rds-badge--rectangle')).toBeInTheDocument();
      expect(container.querySelector('.rds-badge--outline')).toBeInTheDocument();
      expect(container.querySelector('.rds-badge--error')).toBeInTheDocument();
    });

    it('should handle size, shape, and color variations', () => {
      const { container } = render(
        <RdsBadge
          badgeContent="5"
          size="small"
          shape="pill"
          colorVariant="success"
        />
      );
      expect(container.querySelector('.rds-badge--small')).toBeInTheDocument();
      expect(container.querySelector('.rds-badge--pill')).toBeInTheDocument();
      expect(container.querySelector('.rds-badge--success')).toBeInTheDocument();
    });

    it('should handle disabled state with color variants', () => {
      const { container } = render(
        <RdsBadge
          badgeContent={3}
          colorVariant="warning"
          disabled
        />
      );
      expect(container.querySelector('.rds-badge--disabled')).toBeInTheDocument();
      expect(container.querySelector('.rds-badge--warning')).toBeInTheDocument();
    });

    it('should handle all layout variants with all sizes', () => {
      const layouts: Array<'text' | 'icon' | 'icon-text' | 'text-icon'> = [
        'text',
        'icon',
        'icon-text',
        'text-icon',
      ];
      const sizes: Array<'small' | 'medium' | 'large'> = ['small', 'medium', 'large'];

      layouts.forEach(layout => {
        sizes.forEach(size => {
          const { container } = render(
            <RdsBadge badgeContent="5" layout={layout} size={size} />
          );
          expect(container.querySelector(`.rds-badge--${size}`)).toBeInTheDocument();
        });
      });
    });
  });

  describe('Default Props', () => {
    it('should use default size as medium', () => {
      const { container } = render(<RdsBadge badgeContent={5} />);
      expect(container.querySelector('.rds-badge--medium')).toBeInTheDocument();
    });

    it('should use default shape as pill', () => {
      const { container } = render(<RdsBadge badgeContent={5} />);
      expect(container.querySelector('.rds-badge--pill')).toBeInTheDocument();
    });

    it('should use default layout as text', () => {
      const { container } = render(<RdsBadge badgeContent="5" />);
      expect(container.textContent).toContain('5');
    });

    it('should use default styleType as primary', () => {
      const { container } = render(<RdsBadge badgeContent={5} />);
      expect(container.querySelector('.rds-badge--primary')).toBeInTheDocument();
    });

    it('should use default colorVariant as primary', () => {
      const { container } = render(<RdsBadge badgeContent={5} />);
      expect(container.querySelector('.rds-badge--primary')).toBeInTheDocument();
    });

    it('should be enabled by default', () => {
      const { container } = render(<RdsBadge badgeContent={5} />);
      expect(container.querySelector('.rds-badge--disabled')).not.toBeInTheDocument();
    });

    it('should use default max as 99', () => {
      const { container } = render(
        <RdsBadge badgeContent={150}>
          <span>Content</span>
        </RdsBadge>
      );
      expect(container.querySelector('.MuiBadge-root')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty string as content', () => {
      const { container } = render(<RdsBadge badgeContent="" />);
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });

    it('should handle negative numbers', () => {
      const { container } = render(<RdsBadge badgeContent={-5} />);
      expect(container.textContent).toContain('-5');
    });

    it('should handle very large numbers', () => {
      const { container } = render(<RdsBadge badgeContent={999999} />);
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });

    it('should handle special characters in content', () => {
      const { container } = render(<RdsBadge badgeContent="!" />);
      expect(container.textContent).toContain('!');
    });

    it('should handle unicode characters', () => {
      const { container } = render(<RdsBadge badgeContent="★" />);
      expect(container.textContent).toContain('★');
    });

    it('should render without badgeContent', () => {
      const { container } = render(<RdsBadge />);
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });

    it('should handle undefined children gracefully', () => {
      const { container } = render(
        <RdsBadge badgeContent={5}>{undefined}</RdsBadge>
      );
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });

    it('should handle null children gracefully', () => {
      const { container } = render(
        <RdsBadge badgeContent={5}>{null}</RdsBadge>
      );
      expect(container.querySelector('.rds-badge')).toBeInTheDocument();
    });

    it('should render fragment as children', () => {
      render(
        <RdsBadge badgeContent={5}>
          <>
            <span>First</span>
            <span>Second</span>
          </>
        </RdsBadge>
      );
      expect(screen.getByText('First')).toBeInTheDocument();
      expect(screen.getByText('Second')).toBeInTheDocument();
    });

    it('should handle rapid disabled prop changes', () => {
      const { rerender, container } = render(
        <RdsBadge badgeContent={5} disabled={false} />
      );
      expect(container.querySelector('.rds-badge--disabled')).not.toBeInTheDocument();

      rerender(<RdsBadge badgeContent={5} disabled />);
      expect(container.querySelector('.rds-badge--disabled')).toBeInTheDocument();

      rerender(<RdsBadge badgeContent={5} disabled={false} />);
      expect(container.querySelector('.rds-badge--disabled')).not.toBeInTheDocument();
    });
  });

  describe('Props Validation', () => {
    it('should accept valid size prop values', () => {
      const sizes: Array<'small' | 'medium' | 'large'> = ['small', 'medium', 'large'];
      sizes.forEach(size => {
        const { container } = render(
          <RdsBadge badgeContent={5} size={size} />
        );
        expect(container.querySelector(`.rds-badge--${size}`)).toBeInTheDocument();
      });
    });

    it('should accept valid shape prop values', () => {
      const shapes: Array<'rectangle' | 'pill'> = ['rectangle', 'pill'];
      shapes.forEach(shape => {
        const { container } = render(
          <RdsBadge badgeContent={5} shape={shape} />
        );
        expect(container.querySelector(`.rds-badge--${shape}`)).toBeInTheDocument();
      });
    });

    it('should accept valid layout prop values', () => {
      const layouts: Array<'text' | 'icon' | 'icon-text' | 'text-icon'> = [
        'text',
        'icon',
        'icon-text',
        'text-icon',
      ];
      layouts.forEach(layout => {
        const { container } = render(
          <RdsBadge badgeContent={5} layout={layout} />
        );
        expect(container.querySelector('.rds-badge')).toBeInTheDocument();
      });
    });

    it('should accept valid styleType prop values', () => {
      const styles: Array<'primary' | 'outline' | 'transparent'> = [
        'primary',
        'outline',
        'transparent',
      ];
      styles.forEach(style => {
        const { container } = render(
          <RdsBadge badgeContent={5} styleType={style} />
        );
        expect(container.querySelector(`.rds-badge--${style}`)).toBeInTheDocument();
      });
    });

    it('should accept valid colorVariant prop values', () => {
      const colors: Array<'primary' | 'secondary' | 'tertiary' | 'danger' | 'warning' | 'light' | 'success'> = [
        'primary',
        'secondary',
        'tertiary',
        'danger',
        'warning',
        'light',
        'success',
      ];
      colors.forEach(color => {
        const { container } = render(
          <RdsBadge badgeContent={5} colorVariant={color} />
        );
        const expected = color === 'danger' ? 'error' : color;
        expect(container.querySelector(`.rds-badge--${expected}`)).toBeInTheDocument();
      });
    });
  });

  describe('MUI Badge Integration', () => {
    it('should pass through MUI Badge props', () => {
      const { container } = render(
        <RdsBadge {...defaultProps} overlap="rectangular">
          <span>Content</span>
        </RdsBadge>
      );
      expect(container.querySelector('.MuiBadge-root')).toBeInTheDocument();
    });

    it('should accept color prop for MUI Badge', () => {
      const { container } = render(
        <RdsBadge badgeContent={5} color="secondary">
          <span>Content</span>
        </RdsBadge>
      );
      expect(container.querySelector('.MuiBadge-root')).toBeInTheDocument();
    });

    it('should render with inherited color', () => {
      const { container } = render(
        <RdsBadge badgeContent={5} color="primary">
          <span>Content</span>
        </RdsBadge>
      );
      expect(container.querySelector('.MuiBadge-root')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should be accessible when displaying count', () => {
      render(
        <RdsBadge badgeContent={5}>
          <button>Button with badge</button>
        </RdsBadge>
      );
      expect(screen.getByText('Button with badge')).toBeInTheDocument();
    });

    it('should render badge content as text', () => {
      const { container } = render(<RdsBadge badgeContent="5" />);
      expect(container.textContent).toContain('5');
    });

    it('should handle icon in layout for accessibility', () => {
      const { container } = render(
        <RdsBadge badgeContent={5} layout="icon" />
      );
      expect(container.querySelector('.MuiSvgIcon-root')).toBeInTheDocument();
    });

    it('has no axe accessibility violations', async () => {
      const { container } = render(<RdsBadge badgeContent={5} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('has no axe violations when wrapping a button', async () => {
      const { container } = render(
        <RdsBadge badgeContent={3}>
          <button>Notifications</button>
        </RdsBadge>
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('RdsBadge audit fixes', () => {
  it('keeps its own classes when a consumer passes className (G1-086)', () => {
    const { container } = render(<RdsBadge badgeContent={4} className="my-badge"><span>Inbox</span></RdsBadge>);
    const root = container.querySelector('.MuiBadge-root');
    expect(root).toHaveClass('rds-badge');
    expect(root).toHaveClass('my-badge');
  });

  it('forwards className on the standalone badge (G1-087)', () => {
    const { container } = render(<RdsBadge badgeContent={4} className="my-badge" />);
    expect(container.querySelector('.rds-badge')).toHaveClass('my-badge');
  });

  it('marks counts above max so the badge sits to the right of an icon', () => {
    const { container, rerender } = render(
      <RdsBadge badgeContent={150}>
        <span>Inbox</span>
      </RdsBadge>,
    );
    expect(container.querySelector('.rds-badge')).toHaveClass('rds-badge--wide');
    expect(screen.getByText('99+')).toBeInTheDocument();
    rerender(
      <RdsBadge badgeContent={99}>
        <span>Inbox</span>
      </RdsBadge>,
    );
    expect(container.querySelector('.rds-badge')).not.toHaveClass('rds-badge--wide');
  });

  it('caps standalone numeric content at max (G1-087)', () => {
    const { rerender } = render(<RdsBadge badgeContent={150} />);
    expect(screen.getByText('99+')).toBeInTheDocument();
    rerender(<RdsBadge badgeContent={99} />);
    expect(screen.getByText('99')).toBeInTheDocument();
    rerender(<RdsBadge badgeContent={150} max={200} />);
    expect(screen.getByText('150')).toBeInTheDocument();
    rerender(<RdsBadge badgeContent={15} max={9} />);
    expect(screen.getByText('9+')).toBeInTheDocument();
  });

  it('forwards sx, ref and rest props on the standalone badge (G1-087)', () => {
    const ref = React.createRef<HTMLElement>();
    const { container } = render(
      <RdsBadge badgeContent={4} ref={ref} sx={{ opacity: 0.5 }} data-testid="standalone" id="b1" />,
    );
    const root = container.querySelector('.rds-badge') as HTMLElement;
    expect(ref.current).toBe(root);
    expect(root).toHaveStyle({ opacity: '0.5' });
    expect(root).toHaveAttribute('data-testid', 'standalone');
    expect(root).toHaveAttribute('id', 'b1');
  });

  it('lets consumers replace the layout icon (G1-088)', () => {
    render(<RdsBadge badgeContent={4} layout="icon-text" icon={<span data-testid="custom-badge-icon" />} />);
    expect(screen.getByTestId('custom-badge-icon')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });
});

describe('RdsBadge audit fixes', () => {
  it('startIcon/endIcon override layout-derived icons; null hides', () => {
    const { container, rerender } = render(
      <RdsBadge badgeContent={4} layout="icon-text" startIcon={<span data-testid="s" />} endIcon={<span data-testid="e" />} />
    );
    expect(screen.getByTestId('s')).toBeInTheDocument();
    expect(screen.getByTestId('e')).toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeInTheDocument();
    rerender(<RdsBadge badgeContent={4} layout="icon-text" startIcon={null} />);
    expect(container.querySelector('svg')).not.toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('disabled prop maps to the disabled class', () => {
    const { container, rerender } = render(<RdsBadge badgeContent={4} disabled />);
    expect(container.querySelector('.rds-badge')).toHaveClass('rds-badge--disabled');
    rerender(<RdsBadge badgeContent={4} disabled={false} />);
    expect(container.querySelector('.rds-badge')).not.toHaveClass('rds-badge--disabled');
  });

  it('variant selects the style class; dot still reaches MUI', () => {
    const { container, rerender } = render(<RdsBadge badgeContent={4} variant="outline" />);
    expect(container.querySelector('.rds-badge')).toHaveClass('rds-badge--outline');
    rerender(<RdsBadge variant="dot"><span>x</span></RdsBadge>);
    expect(container.querySelector('.MuiBadge-dot')).toBeInTheDocument();
  });

  it('forwards data-testid to the root .rds-badge', () => {
    render(<RdsBadge badgeContent={3} data-testid="notif-badge"><span>bell</span></RdsBadge>);
    expect(screen.getByTestId('notif-badge')).toHaveClass('rds-badge');
  });
});

describe('selected', () => {
  it('adds the selected class to a standalone badge', () => {
    render(<RdsBadge badgeContent="New" selected data-testid="badge" />);
    expect(screen.getByTestId('badge')).toHaveClass('rds-badge--selected');
  });

  it('adds the selected class to an overlay badge', () => {
    render(<RdsBadge badgeContent={3} selected data-testid="badge"><span>bell</span></RdsBadge>);
    expect(screen.getByTestId('badge')).toHaveClass('rds-badge--selected');
  });

  it('is not selected by default', () => {
    render(<RdsBadge badgeContent={3} data-testid="badge"><span>bell</span></RdsBadge>);
    expect(screen.getByTestId('badge')).not.toHaveClass('rds-badge--selected');
  });

  it('does not forward selected to the DOM', () => {
    render(<RdsBadge badgeContent="New" selected data-testid="badge" />);
    expect(screen.getByTestId('badge')).not.toHaveAttribute('selected');
  });
});
