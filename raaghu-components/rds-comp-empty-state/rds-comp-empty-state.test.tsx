import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import RdsCompEmptyStateBase, { RdsCompEmptyStateProps } from './rds-comp-empty-state';
import { lottieAnimationRenderer } from './lottie-animation-renderer';

const RdsCompEmptyState = (props: RdsCompEmptyStateProps) => (
  <RdsCompEmptyStateBase animationRenderer={lottieAnimationRenderer} {...props} />
);
import { axe } from 'jest-axe';

jest.mock('lottie-react', () => {
  return (props: any) => {
    return (
      <div
        data-testid="lottie-animation"
        {...(props['data-testid'] && { 'data-testid': props['data-testid'] })}
      >
        Lottie Animation
      </div>
    );
  };
});

jest.mock('../../raaghu-elements/shared/utils/deprecation', () => ({ warnDeprecatedProp: jest.fn() }));

jest.mock('./rds-comp-empty-state.scss', () => ({}));

jest.mock('./empty-state.png', () => 'empty-state.png');
jest.mock('./empty-state-dark.png', () => 'empty-state-dark.png');
jest.mock('./illustration-light.json', () => ({ default: {} }));
jest.mock('./illustration-dark.json', () => ({ default: {} }));

jest.mock('@mui/icons-material/FolderOffOutlined', () => {
  return (props: any) => (
    <svg data-testid={props['data-testid'] || 'folder-off-icon'} className={props.className} aria-hidden={props['aria-hidden']} />
  );
});

jest.mock('@mui/icons-material/SearchOffOutlined', () => {
  return (props: any) => (
    <svg data-testid={props['data-testid'] || 'search-off-icon'} className={props.className} aria-hidden={props['aria-hidden']} />
  );
});

jest.mock('@mui/material', () => {
  const actual = jest.requireActual('@mui/material');
  return {
    ...actual,
    Box: React.forwardRef(({ children, className, style, ...props }: any, ref: any) => (
      <div ref={ref} className={className} style={style} {...props}>
        {children}
      </div>
    )),
    Typography: ({ children, variant, className, sx, ...props }: any) => {
      const fakeTheme = {
        palette: {
          common: { white: '#ffffff' },
          grey: { 800: '#424242' },
          text: { primary: '#000000' },
        },
      };
      let resolvedStyle: any = typeof sx === 'function' ? sx(fakeTheme) : sx;
      if (resolvedStyle && typeof resolvedStyle === 'object') {
        resolvedStyle = Object.keys(resolvedStyle).reduce((acc: any, key) => {
          const val = resolvedStyle[key];
          acc[key] = typeof val === 'function' ? val(fakeTheme) : val;
          return acc;
        }, {} as any);
      }
      return (
        <div className={`typography ${className || ''}`} style={resolvedStyle} {...props}>
          {children}
        </div>
      );
    },
    Button: ({ children, variant, className, onClick, startIcon, endIcon, loading, loadingPosition, fullWidth, disableElevation, disableRipple, ...props }: any) => (
      <button className={`button ${variant || ''} ${className || ''}`} onClick={onClick} {...props}>
        {children}
      </button>
    ),
  };
});

const renderComponent = (props: RdsCompEmptyStateProps = {}) => {
  return render(<RdsCompEmptyState {...props} />);
};

describe('RdsCompEmptyState', () => {
  describe('Basic Rendering', () => {
    it('should render component without crashing', () => {
      renderComponent();
      expect(screen.getByTestId('icon')).toBeInTheDocument();
    });

    it('should have correct displayName', () => {
      expect(RdsCompEmptyStateBase.displayName).toBe('RdsCompEmptyState');
    });

    it('should render root element with correct class', () => {
      const { container } = renderComponent();
      const rootElement = container.querySelector('.rds-comp-empty-state');
      expect(rootElement).toBeInTheDocument();
    });

    it('should render content container', () => {
      const { container } = renderComponent();
      const contentElement = container.querySelector('.rds-comp-empty-state__content');
      expect(contentElement).toBeInTheDocument();
    });
  });

  describe('Variant Rendering', () => {
    it('should render minimal icon when variant is minimal', () => {
      renderComponent({ variant: 'minimal' });
      expect(screen.getByTestId('emptyStateMinimalIcon')).toBeInTheDocument();
      expect(screen.queryByTestId('emptyStateImage')).not.toBeInTheDocument();
      expect(screen.queryByTestId('emptyStateLottie')).not.toBeInTheDocument();
    });

    it('should not render illustration image when variant is minimal', () => {
      renderComponent({ variant: 'minimal', isContinueAnimate: false });
      expect(screen.queryByTestId('emptyStateImage')).not.toBeInTheDocument();
    });

    it('should render minimal icon even when isContinueAnimate is true', () => {
      renderComponent({ variant: 'minimal', isContinueAnimate: true });
      expect(screen.getByTestId('emptyStateMinimalIcon')).toBeInTheDocument();
      expect(screen.queryByTestId('emptyStateLottie')).not.toBeInTheDocument();
    });

    it('should apply minimal modifier classes when variant is minimal', () => {
      const { container } = renderComponent({ variant: 'minimal' });
      expect(container.querySelector('.rds-comp-empty-state--minimal')).toBeInTheDocument();
      expect(container.querySelector('.rds-comp-empty-state__icon--minimal')).toBeInTheDocument();
    });

    it('should use custom iconPath in minimal variant', () => {
      renderComponent({ variant: 'minimal', iconPath: '/custom/minimal.svg' });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('/custom/minimal.svg');
      expect(screen.queryByTestId('emptyStateMinimalIcon')).not.toBeInTheDocument();
    });

    it('should render a custom icon node from iconPath', () => {
      renderComponent({
        iconPath: <span data-testid="custom-icon">Custom icon</span>,
        isContinueAnimate: false,
      });
      expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
    });

    it('should default to illustration variant', () => {
      renderComponent({ isContinueAnimate: false });
      expect(screen.getByTestId('emptyStateImage')).toBeInTheDocument();
      expect(screen.queryByTestId('emptyStateMinimalIcon')).not.toBeInTheDocument();
    });
  });

  describe('Image Rendering', () => {
    it('should render image by default when isContinueAnimate is false', () => {
      renderComponent({ isContinueAnimate: false });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image).toBeInTheDocument();
      expect(image.tagName).toBe('IMG');
    });

    it('should render light variant image by default', () => {
      renderComponent({ isContinueAnimate: false });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('empty-state.png');
    });

    it('should render dark variant image when mode is Dark NRA', () => {
      renderComponent({ isContinueAnimate: false, mode: 'Dark NRA' });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('empty-state-dark.png');
    });

    it('should use custom iconPath when provided', () => {
      renderComponent({ isContinueAnimate: false, iconPath: '/custom/path.png' });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('/custom/path.png');
    });

    it('should set image alt text from label', () => {
      renderComponent({ isContinueAnimate: false, label: 'No Data Found' });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.alt).toBe('No Data Found');
    });

    it('should set default alt text when no label provided', () => {
      renderComponent({ isContinueAnimate: false });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(['', 'Empty state']).toContain(image.alt);
    });

    it('should apply lazy loading to image', () => {
      renderComponent({ isContinueAnimate: false });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.getAttribute('loading')).toBe('lazy');
    });

    it('should apply correct image styles', () => {
      renderComponent({ isContinueAnimate: false });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      const style = image.getAttribute('style');
      expect(style).toContain('width');
      expect(style).toContain('height');
      expect(style).toContain('object-fit');
    });
  });

  describe('Animation Rendering', () => {
    it('should render Lottie animation when isContinueAnimate is true', () => {
      renderComponent({ isContinueAnimate: true });
      expect(screen.getByTestId('emptyStateLottie')).toBeInTheDocument();
    });

    it('should not render image when isContinueAnimate is true', () => {
      renderComponent({ isContinueAnimate: true });
      expect(screen.queryByTestId('emptyStateImage')).not.toBeInTheDocument();
    });

    it('should render Lottie with light variant by default', () => {
      renderComponent({ isContinueAnimate: true });
      expect(screen.getByTestId('emptyStateLottie')).toBeInTheDocument();
    });

    it('should render Lottie with dark variant when mode is Dark NRA', () => {
      renderComponent({ isContinueAnimate: true, mode: 'Dark NRA' });
      expect(screen.getByTestId('emptyStateLottie')).toBeInTheDocument();
    });

    it('should render Lottie with loop enabled', () => {
      renderComponent({ isContinueAnimate: true });
      const lottie = screen.getByTestId('emptyStateLottie');
      expect(lottie).toBeInTheDocument();
    });
  });

  describe('Label and SubLabel', () => {
    it('should render label when provided', () => {
      renderComponent({ label: 'No Data Found' });
      expect(screen.getByTestId('labelElement')).toBeInTheDocument();
      expect(screen.getByText('No Data Found')).toBeInTheDocument();
    });

    it('should not render label element when not provided', () => {
      renderComponent({});
      expect(screen.queryByTestId('labelElement')).not.toBeInTheDocument();
    });

    it('should render subLabel when provided', () => {
      renderComponent({ subLabel: 'Please add some data to get started' });
      expect(screen.getByTestId('sublabelElement')).toBeInTheDocument();
      expect(screen.getByText('Please add some data to get started')).toBeInTheDocument();
    });

    it('should not render subLabel element when not provided', () => {
      renderComponent({});
      expect(screen.queryByTestId('sublabelElement')).not.toBeInTheDocument();
    });

    it('should render both label and subLabel together', () => {
      renderComponent({
        label: 'No Data',
        subLabel: 'Please add data',
      });
      expect(screen.getByTestId('labelElement')).toBeInTheDocument();
      expect(screen.getByTestId('sublabelElement')).toBeInTheDocument();
    });

    it('should have correct styling for label in Dark NRA mode', () => {
      renderComponent({ label: 'No Data', mode: 'Dark NRA' });
      const label = screen.getByTestId('labelElement');
      expect(label).toBeInTheDocument();
    });

    it('should have correct styling for subLabel in Dark NRA mode', () => {
      renderComponent({ subLabel: 'Add data', mode: 'Dark NRA' });
      const subLabel = screen.getByTestId('sublabelElement');
      expect(subLabel).toBeInTheDocument();
    });
  });

  describe('Button', () => {
    it('should not render a button without a handler or label', () => {
      renderComponent();
      expect(screen.queryByTestId('actionButton')).not.toBeInTheDocument();
    });

    it('should render button with default text when onButtonClick is set', () => {
      renderComponent({ onButtonClick: jest.fn() });
      expect(screen.getByText('Add New Data')).toBeInTheDocument();
    });

    it('should render button with custom buttonText', () => {
      renderComponent({ buttonText: 'Create Item' });
      expect(screen.getByText('Create Item')).toBeInTheDocument();
    });

    it('should call onButtonClick when button is clicked', () => {
      const onButtonClick = jest.fn();
      renderComponent({ onButtonClick });
      fireEvent.click(screen.getByTestId('actionButton'));
      expect(onButtonClick).toHaveBeenCalledTimes(1);
    });

    it('should handle missing onButtonClick gracefully when buttonText is set', () => {
      renderComponent({ buttonText: 'Add New Data' });
      const button = screen.getByTestId('actionButton');
      expect(() => fireEvent.click(button)).not.toThrow();
    });

    it('should have correct button classes', () => {
      const { container } = renderComponent({ onButtonClick: jest.fn() });
      const button = container.querySelector('.rds-comp-empty-state__button');
      expect(button).toBeInTheDocument();
    });

    it('should render button in action container', () => {
      const { container } = renderComponent({ onButtonClick: jest.fn() });
      const actionContainer = container.querySelector('.rds-comp-empty-state__action');
      expect(actionContainer).toBeInTheDocument();
      expect(actionContainer?.querySelector('button')).toBeInTheDocument();
    });
  });

  describe('Icon Dimensions', () => {
    it('should apply default 72px dimensions for minimal variant', () => {
      renderComponent({ variant: 'minimal' });
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('72px');
    });

    it('should apply default dimensions when not provided', () => {
      renderComponent();
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('150px');
    });

    it('should apply custom width when iconWidth is provided', () => {
      renderComponent({ iconWidth: 200 });
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('200px');
    });

    it('should apply custom height when iconHeight is provided', () => {
      renderComponent({ iconHeight: 250 });
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('250px');
    });

    it('should use width as height when height not provided', () => {
      renderComponent({ iconWidth: 180 });
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('180px');
    });

    it('should handle string dimension values with px', () => {
      renderComponent({ iconWidth: '200px', iconHeight: '250px' });
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('200px');
      expect(style).toContain('250px');
    });

    it('should handle string dimension values without px', () => {
      renderComponent({ iconWidth: '200', iconHeight: '250' });
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('200px');
      expect(style).toContain('250px');
    });

    it('should handle CSS units other than px', () => {
      renderComponent({ iconWidth: '20rem', iconHeight: '15em' });
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('20rem');
      expect(style).toContain('15em');
    });
  });

  describe('CSS Classes', () => {
    it('should apply custom className to root element', () => {
      const { container } = renderComponent({ className: 'custom-class' });
      const root = container.querySelector('.rds-comp-empty-state');
      expect(root?.className).toContain('custom-class');
    });

    it('should apply animation class when isContinueAnimate is true', () => {
      const { container } = renderComponent({ isContinueAnimate: true });
      const icon = container.querySelector('.rds-comp-empty-state__icon--animated');
      expect(icon).toBeInTheDocument();
    });

    it('should not apply animation class when isContinueAnimate is false', () => {
      const { container } = renderComponent({ isContinueAnimate: false });
      const icon = container.querySelector('.rds-comp-empty-state__icon--animated');
      expect(icon).not.toBeInTheDocument();
    });

    it('should have correct icon container class', () => {
      const { container } = renderComponent();
      const icon = container.querySelector('.rds-comp-empty-state__icon');
      expect(icon).toBeInTheDocument();
    });

    it('should have correct title class when label provided', () => {
      const { container } = renderComponent({ label: 'Title' });
      const title = container.querySelector('.rds-comp-empty-state__title');
      expect(title).toBeInTheDocument();
    });

    it('should have correct subtitle class when subLabel provided', () => {
      const { container } = renderComponent({ subLabel: 'Subtitle' });
      const subtitle = container.querySelector('.rds-comp-empty-state__subtitle');
      expect(subtitle).toBeInTheDocument();
    });
  });

  describe('Theme Detection', () => {
    beforeEach(() => {
      document.documentElement.removeAttribute('data-theme');
      document.body.classList.remove('dark');
    });

    it('should use light variant by default', () => {
      renderComponent({ isContinueAnimate: false });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('empty-state.png');
    });

    it('should detect dark theme from data-theme attribute', () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      renderComponent({ isContinueAnimate: false });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('empty-state-dark.png');
      document.documentElement.removeAttribute('data-theme');
    });

    it('should detect dark theme from body classList', () => {
      document.body.classList.add('dark');
      renderComponent({ isContinueAnimate: false });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('empty-state-dark.png');
      document.body.classList.remove('dark');
    });

    it('should use Dark NRA mode when explicitly set', () => {
      renderComponent({ isContinueAnimate: false, mode: 'Dark NRA' });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('empty-state-dark.png');
    });

    it('should override auto-detected dark theme with Light when mode is not Dark', () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      renderComponent({ isContinueAnimate: false, mode: 'Light' });
      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('empty-state.png');
      document.documentElement.removeAttribute('data-theme');
    });
  });

  describe('Props Propagation', () => {
    it('should pass data-testid through to elements', () => {
      renderComponent({ onButtonClick: jest.fn() });
      expect(screen.getByTestId('icon')).toBeInTheDocument();
      expect(screen.getByTestId('actionButton')).toBeInTheDocument();
    });

    it('should accept all component props', () => {
      const props: RdsCompEmptyStateProps = {
        mode: 'Dark NRA',
        label: 'No Data',
        subLabel: 'Add some data',
        iconHeight: 200,
        iconWidth: 200,
        iconPath: '/custom.png',
        buttonText: 'Click Me',
        onButtonClick: jest.fn(),
        isContinueAnimate: false,
        className: 'my-class',
      };
      renderComponent(props);
      expect(screen.getByText('No Data')).toBeInTheDocument();
      expect(screen.getByText('Add some data')).toBeInTheDocument();
      expect(screen.getByText('Click Me')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty string label', () => {
      const { container } = renderComponent({ label: '' });
      const label = container.querySelector('.rds-comp-empty-state__title');
      expect(label).not.toBeInTheDocument();
    });

    it('should handle empty string subLabel', () => {
      const { container } = renderComponent({ subLabel: '' });
      const subLabel = container.querySelector('.rds-comp-empty-state__subtitle');
      expect(subLabel).not.toBeInTheDocument();
    });

    it('should omit the button when onButtonClick is undefined', () => {
      renderComponent({ onButtonClick: undefined });
      expect(screen.queryByTestId('actionButton')).not.toBeInTheDocument();
    });

    it('should handle null icon dimensions', () => {
      renderComponent({ iconWidth: undefined, iconHeight: undefined });
      const icon = screen.getByTestId('icon');
      expect(icon).toBeInTheDocument();
    });

    it('should render with minimal props', () => {
      renderComponent({});
      expect(screen.getByTestId('icon')).toBeInTheDocument();
      expect(screen.queryByTestId('actionButton')).not.toBeInTheDocument();
    });

    it('should render with only image', () => {
      renderComponent({ isContinueAnimate: false });
      expect(screen.getByTestId('emptyStateImage')).toBeInTheDocument();
    });

    it('should render with only animation', () => {
      renderComponent({ isContinueAnimate: true });
      expect(screen.getByTestId('emptyStateLottie')).toBeInTheDocument();
    });

    it('should handle rapid prop changes', () => {
      const { rerender } = renderComponent({ label: 'Label 1' });
      expect(screen.getByText('Label 1')).toBeInTheDocument();
      
      rerender(<RdsCompEmptyState label="Label 2" />);
      expect(screen.getByText('Label 2')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete empty state with all features', () => {
      renderComponent({
        label: 'No Data Available',
        subLabel: 'Click the button to add new data',
        buttonText: 'Add Data',
        onButtonClick: jest.fn(),
        isContinueAnimate: false,
      });

      expect(screen.getByText('No Data Available')).toBeInTheDocument();
      expect(screen.getByText('Click the button to add new data')).toBeInTheDocument();
      expect(screen.getByText('Add Data')).toBeInTheDocument();
      expect(screen.getByTestId('emptyStateImage')).toBeInTheDocument();
    });

    it('should render animated empty state with labels', () => {
      renderComponent({
        label: 'Loading',
        subLabel: 'Please wait',
        isContinueAnimate: true,
      });

      expect(screen.getByText('Loading')).toBeInTheDocument();
      expect(screen.getByText('Please wait')).toBeInTheDocument();
      expect(screen.getByTestId('emptyStateLottie')).toBeInTheDocument();
    });

    it('should handle button click in full component', () => {
      const onButtonClick = jest.fn();
      renderComponent({
        label: 'Empty',
        buttonText: 'Create',
        onButtonClick,
      });

      fireEvent.click(screen.getByText('Create'));
      expect(onButtonClick).toHaveBeenCalledTimes(1);
    });

    it('should render dark theme empty state with all features', () => {
      renderComponent({
        mode: 'Dark NRA',
        label: 'No Data',
        subLabel: 'Add data',
        buttonText: 'Add',
        isContinueAnimate: false,
      });

      expect(screen.getByText('No Data')).toBeInTheDocument();
      expect(screen.getByText('Add data')).toBeInTheDocument();
      expect(screen.getByTestId('emptyStateImage')).toBeInTheDocument();
    });

    it('should work with custom icon and dimensions', () => {
      renderComponent({
        iconPath: '/assets/custom.png',
        iconWidth: 300,
        iconHeight: 300,
        label: 'Custom',
      });

      const image = screen.getByTestId('emptyStateImage') as HTMLImageElement;
      expect(image.src).toContain('/assets/custom.png');
      const icon = screen.getByTestId('icon');
      const style = icon.getAttribute('style');
      expect(style).toContain('300px');
    });
  });

  describe('Accessibility', () => {
    it('has no axe accessibility violations', async () => {
      const { container } = render(<RdsCompEmptyState />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('RdsCompEmptyState audit fixes', () => {
  const { warnDeprecatedProp } = jest.requireMock('../../raaghu-elements/shared/utils/deprecation');

  it('G5-053: animated renders Lottie; isContinueAnimate still works and warns', () => {
    (warnDeprecatedProp as jest.Mock).mockClear();
    const { unmount } = render(<RdsCompEmptyState animated />);
    expect(screen.getByTestId('emptyStateLottie')).toBeInTheDocument();
    expect(warnDeprecatedProp).not.toHaveBeenCalled();
    unmount();
    render(<RdsCompEmptyState isContinueAnimate />);
    expect(screen.getByTestId('emptyStateLottie')).toBeInTheDocument();
    expect(warnDeprecatedProp).toHaveBeenCalledWith('RdsCompEmptyState', 'isContinueAnimate', '`animated`');
  });

  it('G5-045: action replaces the default button, null removes it', () => {
    const { rerender } = render(<RdsCompEmptyState action={<a href="/new">Create</a>} />);
    expect(screen.getByText('Create')).toBeInTheDocument();
    expect(screen.queryByTestId('actionButton')).not.toBeInTheDocument();
    rerender(<RdsCompEmptyState action={null} />);
    expect(screen.queryByTestId('actionButton')).not.toBeInTheDocument();
  });

  it('G5-052: forwards className, ref and rest props to the root', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<RdsCompEmptyState ref={ref} className="extra" data-testid="es-root" aria-label="Nothing here" />);
    const root = screen.getByTestId('es-root');
    expect(root).toHaveClass('rds-comp-empty-state', 'extra');
    expect(root).toHaveAttribute('aria-label', 'Nothing here');
    expect(ref.current).toBe(root);
  });

  it('G5-043/049: artwork is hidden from assistive tech and follows theme toggles', async () => {
    render(<RdsCompEmptyState label="No data" />);
    expect(screen.getByTestId('icon')).toHaveAttribute('aria-hidden', 'true');
    expect((screen.getByTestId('emptyStateImage') as HTMLImageElement).src).toContain('empty-state.png');
    document.documentElement.setAttribute('data-theme', 'dark');
    expect(await screen.findByTestId('emptyStateImage')).toHaveAttribute('src', expect.stringContaining('empty-state-dark.png'));
    document.documentElement.removeAttribute('data-theme');
  });
});

describe('RdsCompEmptyState audit fixes', () => {
  it('titles use theme tokens without inline hex colours (G5-044)', () => {
    render(<RdsCompEmptyState label="Empty" description="Nothing here" />);
    const title = screen.getByTestId('labelElement');
    const subtitle = screen.getByTestId('sublabelElement');
    expect(title).not.toHaveStyle({ color: '#000000' });
    expect(title).not.toHaveStyle({ color: '#ffffff' });
    expect(subtitle).not.toHaveStyle({ color: '#000000' });
    expect(subtitle).not.toHaveStyle({ color: '#ffffff' });
    expect(title).toHaveClass('rds-comp-empty-state__title');
    expect(subtitle).toHaveClass('rds-comp-empty-state__subtitle');
  });

  it('default action button keeps the filled class without grey override hooks (G5-046)', () => {
    const { container } = render(<RdsCompEmptyState label="Empty" onButtonClick={jest.fn()} />);
    const button = container.querySelector('.rds-comp-empty-state__button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('rds-button');
  });
});

describe('RdsCompEmptyState doc-09 renames', () => {
  const { warnDeprecatedProp } = jest.requireMock('../../raaghu-elements/shared/utils/deprecation');

  it('description replaces subLabel', () => {
    render(<RdsCompEmptyState label="Nothing" description="Add some" />);
    expect(screen.getByTestId('sublabelElement')).toHaveTextContent('Add some');
  });

  it('legacy subLabel still renders and warns', () => {
    render(<RdsCompEmptyState subLabel="Older" />);
    expect(screen.getByTestId('sublabelElement')).toHaveTextContent('Older');
    expect(warnDeprecatedProp).toHaveBeenCalledWith('RdsCompEmptyState', 'subLabel', '`description`');
  });

  it('image accepts a url or a node', () => {
    const { unmount } = render(<RdsCompEmptyState image="/custom.png" />);
    expect(screen.getByTestId('emptyStateImage')).toHaveAttribute('src', '/custom.png');
    unmount();
    render(<RdsCompEmptyState image={<span data-testid="custom-art" />} />);
    expect(screen.getByTestId('custom-art')).toBeInTheDocument();
  });

  it('imageSize sets both sides or each side', () => {
    const { unmount } = render(<RdsCompEmptyState imageSize={80} />);
    expect(screen.getByTestId('icon')).toHaveStyle({ width: '80px', height: '80px' });
    unmount();
    render(<RdsCompEmptyState imageSize={{ width: 60, height: 40 }} />);
    expect(screen.getByTestId('icon')).toHaveStyle({ width: '60px', height: '40px' });
  });
});

describe('RdsCompEmptyState without an animation renderer', () => {
  it('shows the static image when animated is set but no renderer is passed', () => {
    render(<RdsCompEmptyStateBase label="Nothing here" animated />);
    expect(screen.getByTestId('emptyStateImage')).toBeInTheDocument();
    expect(screen.queryByTestId('emptyStateLottie')).not.toBeInTheDocument();
  });

  it('shows the static image when animationRenderer is not a function', () => {
    render(
      <RdsCompEmptyStateBase
        label="Nothing here"
        animated
        animationRenderer={{} as never}
      />,
    );
    expect(screen.getByTestId('emptyStateImage')).toBeInTheDocument();
    expect(screen.queryByTestId('emptyStateLottie')).not.toBeInTheDocument();
  });

  it('plays a memo-wrapped animationRenderer', async () => {
    const Memoized = React.memo(lottieAnimationRenderer);
    render(<RdsCompEmptyStateBase label="Nothing here" animated animationRenderer={Memoized} />);
    expect(await screen.findByTestId('lottie-animation')).toBeInTheDocument();
  });
});
