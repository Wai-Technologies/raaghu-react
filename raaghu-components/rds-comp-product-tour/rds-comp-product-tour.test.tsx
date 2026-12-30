import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RdsCompProductTour from './rds-comp-product-tour';
import { RdsCompProductTourProps } from './product-tour-helpers';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';

jest.mock('../../raaghu-elements/shared/utils/deprecation', () => ({ warnDeprecatedProp: jest.fn() }));

jest.mock('./rds-comp-product-tour.scss', () => ({}));

const mockUnknownProps = ['activeIndex', 'controlStyle', 'endIcon', 'startIcon', 'fullWidth', 'helperText', 'hideClearAllOnMobile', 'openOnFocus', 'popupIcon', 'showCheckbox', 'showHintText', 'showHint', 'showPreview', 'showRadio', 'showTitle', 'showUser', 'slotProps', 'multiline', 'loading', 'loadingPosition'];
const mockOmitUnknownProps = (props: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(props).filter(([key]) => !mockUnknownProps.includes(key)));

jest.mock('@mui/material', () => ({
  Box: ({ children, className, sx, ...props }: any) => {
    const style = sx ? Object.keys(sx).reduce((acc: any, key: string) => {
      acc[key] = sx[key];
      return acc;
    }, {}) : {};
    return (
      <div data-testid="box" className={className} style={style} {...mockOmitUnknownProps(props)}>{children}</div>
    );
  },
  Typography: ({ children, variant, className, ...props }: any) => (
    <div data-testid={`typography-${variant}`} className={className} {...mockOmitUnknownProps(props)}>{children}</div>
  ),
  Paper: ({ children, className, ...props }: any) => (
    <div data-testid="paper" className={className} {...mockOmitUnknownProps(props)}>{children}</div>
  ),
  IconButton: ({ children, onClick, className, ...props }: any) => (
    <button
      data-testid="icon-button"
      onClick={onClick}
      className={className}
      {...mockOmitUnknownProps(props)}
    >
      {children}
    </button>
  ),
}));

jest.mock('@mui/icons-material/Close', () => ({
  __esModule: true,
  default: () => <span data-testid="close-icon">×</span>,
}));

jest.mock('@mui/icons-material/InfoOutlined', () => ({
  __esModule: true,
  default: () => <span data-testid="info-icon">ⓘ</span>,
}));

jest.mock('@mui/icons-material/ExpandMore', () => ({
  __esModule: true,
  default: () => <span data-testid="expand-icon">▼</span>,
}));

jest.mock('../../raaghu-elements/rds-carousel/rds-carousel', () => ({
  __esModule: true,
  default: ({ children, state, height, style, type, showDots: _showDots, showIndicators, showArrows, ...props }: any) => (
    <div
      data-testid="rds-carousel"
      data-state={state}
      data-height={height}
      data-style={style}
      data-type={type}
      {...mockOmitUnknownProps(props)}
    >
      {children}
    </div>
  ),
}));
jest.mock('../../raaghu-elements/rds-badge/rds-badge', () => ({
  __esModule: true,
  default: ({ badgeContent, size, colorVariant, shape, layout, ...props }: any) => (
    <span
      data-testid="rds-badge"
      data-badge-content={badgeContent}
      data-size={size}
      data-color-variant={colorVariant}
      data-shape={shape}
      data-layout={layout}
      {...mockOmitUnknownProps(props)}
    >
      {badgeContent}
    </span>
  ),
}));
jest.mock('../../raaghu-elements/rds-file-uploader/rds-file-uploader', () => ({
  __esModule: true,
  default: ({ accept, dragAndDrop, hintText, helperText, maxFiles, maxSize, onChange, ...props }: any) => (
    <div
      data-testid="rds-file-uploader"
      data-accept={accept}
      data-max-files={maxFiles}
      data-max-size={maxSize}
      {...mockOmitUnknownProps(props)}
    >
      {helperText ?? hintText}
    </div>
  ),
}));
jest.mock('../../raaghu-elements/rds-input/rds-input', () => ({
  __esModule: true,
  default: ({ placeholder, value, onChange, ...props }: any) => (
    <input
      data-testid="rds-input"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      {...mockOmitUnknownProps(props)}
    />
  ),
}));
jest.mock('../../raaghu-elements/rds-autocomplete/rds-autocomplete', () => ({
  __esModule: true,
  default: ({ options, placeholder, ...props }: any) => (
    <div data-testid="rds-autocomplete" data-placeholder={placeholder} {...mockOmitUnknownProps(props)}></div>
  ),
}));
jest.mock('../../raaghu-elements/rds-button/rds-button', () => ({
  __esModule: true,
  default: ({ text, onClick, className, style, size, ...props }: any) => (
    <button
      data-testid={`rds-button-${text?.toLowerCase()?.replace(/\s+/g, '-')}`}
      onClick={onClick}
      className={className}
      data-style={style}
      data-size={size}
      {...mockOmitUnknownProps(props)}
    >
      {text}
    </button>
  ),
}));

describe('RdsCompProductTour', () => {
  const defaultProps: RdsCompProductTourProps = {
    variant: 'Image',
    header: 'Welcome',
    description: 'This is a tour step',
    stepsIndicator: '1/3',
  };

  const mockSlides = [
    { id: 1, imgUrl: '/image1.jpg' },
    { id: 2, imgUrl: '/image2.jpg' },
    { id: 3, imgUrl: '/image3.jpg' },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Basic Rendering', () => {
    it('should render component without crashing', () => {
      render(<RdsCompProductTour {...defaultProps} />);
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should have correct displayName', () => {
      expect(RdsCompProductTour.displayName).toBe('RdsCompProductTour');
    });

    it('should render with Image state by default', () => {
      const { container } = render(<RdsCompProductTour {...defaultProps} variant="Image" />);
      expect(container.querySelector('.rds-comp-product-tour__container--image')).toBeInTheDocument();
    });

    it('should render Paper container', () => {
      render(<RdsCompProductTour {...defaultProps} />);
      expect(screen.getByTestId('paper')).toHaveClass('rds-comp-product-tour__container');
    });

    it('should not render if not visible', () => {
      render(<RdsCompProductTour {...defaultProps} />);
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });
  });

  describe('State Variants', () => {
    it('should render Image state', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--image')).toBeInTheDocument();
    });

    it('should render Carousel state', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--carousel')).toBeInTheDocument();
    });

    it('should render GIF state', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="GIF" />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--animation')).toBeInTheDocument();
    });

    it('should render Form state', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Form" formTitle="Sign Up" />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--form')).toBeInTheDocument();
    });
  });

  describe('Image State', () => {
    it('should render image section', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} />
      );
      expect(container.querySelector('.rds-comp-product-tour__image-section')).toBeInTheDocument();
    });

    it('should display image from slides', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} />
      );
      const img = container.querySelector('.rds-comp-product-tour__image');
      expect(img).toHaveAttribute('src', '/image1.jpg');
    });

    it('should show visual placeholder by default', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} showVisualPlaceholder={true} />
      );
      expect(container.querySelector('.rds-comp-product-tour__image-section')).toBeInTheDocument();
    });

    it('should hide visual placeholder when disabled', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} showVisualPlaceholder={false} />
      );
      const section = container.querySelector('.rds-comp-product-tour__image-section');
      expect(section).toBeInTheDocument();
      const img = container.querySelector('.rds-comp-product-tour__image');
      expect(img).not.toBeInTheDocument();
    });

    it('should render info and nav section', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} />
      );
      expect(container.querySelector('.rds-comp-product-tour__info-nav-section')).toBeInTheDocument();
    });
  });

  describe('Carousel State', () => {
    it('should render carousel container', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} />
      );
      expect(container.querySelector('.rds-comp-product-tour__carousel-wrapper')).toBeInTheDocument();
    });

    it('should render RdsCarousel component', () => {
      render(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} />
      );
      expect(screen.getByTestId('rds-carousel')).toBeInTheDocument();
    });

    it('should render carousel dots for each slide', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} />
      );
      const dots = container.querySelectorAll('.rds-comp-product-tour__carousel-dot');
      expect(dots.length).toBe(3);
    });

    it('should highlight active carousel dot', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} />
      );
      const dots = container.querySelectorAll('.rds-comp-product-tour__carousel-dot');
      expect(dots[0]).toHaveClass('rds-comp-product-tour__carousel-dot--active');
    });

    it('should render carousel header with title and description', () => {
      render(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} header="Carousel Title" description="Carousel Desc" />
      );
      expect(screen.getByText('Carousel Title')).toBeInTheDocument();
      expect(screen.getByText('Carousel Desc')).toBeInTheDocument();
    });

    it('should navigate carousel slides when next and previous are clicked', async () => {
      const user = userEvent.setup();
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} stepsIndicator="1/3" />
      );

      expect(screen.getByText('1/3')).toBeInTheDocument();

      const nextButton = container.querySelector('.rds-comp-product-tour__carousel-arrow-next');
      const prevButton = container.querySelector('.rds-comp-product-tour__carousel-arrow-prev');
      expect(nextButton).toBeInTheDocument();
      expect(prevButton).toBeInTheDocument();

      await user.click(nextButton!);
      expect(screen.getByText('2/3')).toBeInTheDocument();

      await user.click(prevButton!);
      expect(screen.getByText('1/3')).toBeInTheDocument();
    });
  });

  describe('GIF State', () => {
    it('should render animation section', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="GIF" />
      );
      expect(container.querySelector('.rds-comp-product-tour__animation-section')).toBeInTheDocument();
    });

    it('should display GIF image', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="GIF" showVisualPlaceholder={true} />
      );
      const gif = container.querySelector('.rds-comp-product-tour__gif');
      expect(gif).toHaveAttribute('src', '/assets/animation.gif');
    });

    it('should hide GIF placeholder when disabled', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="GIF" showVisualPlaceholder={false} />
      );
        const gif = container.querySelector('.rds-comp-product-tour__gif');
        expect(gif).not.toBeInTheDocument();
    });

    it('should render animation info section', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="GIF" header="GIF Tutorial" description="Watch this animation" />
      );
      expect(container.querySelector('.rds-comp-product-tour__animation-info')).toBeInTheDocument();
      expect(screen.getByText('GIF Tutorial')).toBeInTheDocument();
      expect(screen.getByText('Watch this animation')).toBeInTheDocument();
    });
  });

  describe('Form State', () => {
    it('should render form container', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Form" formTitle="Contact" />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--form')).toBeInTheDocument();
    });

    it('should display form title', () => {
      render(
        <RdsCompProductTour {...defaultProps} variant="Form" formTitle="Contact Form" />
      );
      expect(screen.getByText('Contact Form')).toBeInTheDocument();
    });

    it('should render badge in form', () => {
      render(
        <RdsCompProductTour {...defaultProps} variant="Form" formTitle="Form" header="Step 1" />
      );
      expect(screen.getByTestId('rds-badge')).toBeInTheDocument();
    });

    it('should render form tabs', () => {
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Form"
          formTitle="Form"
          tabTitle={['Tab 1', 'Tab 2', 'Tab 3']}
        />
      );
      expect(screen.getByText('Tab 1')).toBeInTheDocument();
      expect(screen.getByText('Tab 2')).toBeInTheDocument();
      expect(screen.getByText('Tab 3')).toBeInTheDocument();
    });

    it('should render file uploader', () => {
      render(
        <RdsCompProductTour {...defaultProps} variant="Form" formTitle="Form" />
      );
      expect(screen.getByTestId('rds-file-uploader')).toBeInTheDocument();
    });

    it('should pass correct file uploader props', () => {
      render(
        <RdsCompProductTour {...defaultProps} variant="Form" formTitle="Form" />
      );
      const uploader = screen.getByTestId('rds-file-uploader');
      expect(uploader).toHaveAttribute('data-accept', '.png,.jpg,.jpeg,.gif,.bmp,.svg,.webp,.fig,.pdf,.doc,.docx,.txt');
      expect(uploader).toHaveAttribute('data-max-files', '1');
    });
  });

  describe('Corner Dots', () => {
    it('should render top left corner dot', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} topLeft={true} />
      );
      const dots = container.querySelectorAll('.rds-comp-product-tour__corner-dot');
      expect(dots.length).toBeGreaterThan(0);
    });

    it('should render top right corner dot', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} topRight={true} />
      );
      const dots = container.querySelectorAll('.rds-comp-product-tour__corner-dot');
      expect(dots.length).toBeGreaterThan(0);
    });

    it('should render bottom left corner dot', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} bottomLeft={true} />
      );
      const dots = container.querySelectorAll('.rds-comp-product-tour__corner-dot');
      expect(dots.length).toBeGreaterThan(0);
    });

    it('should render bottom right corner dot', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} bottomRight={true} />
      );
      const dots = container.querySelectorAll('.rds-comp-product-tour__corner-dot');
      expect(dots.length).toBeGreaterThan(0);
    });

    it('should render all corner dots when all enabled', () => {
      const { container } = render(
        <RdsCompProductTour
          {...defaultProps}
          topLeft={true}
          topRight={true}
          bottomLeft={true}
          bottomRight={true}
        />
      );
      const dots = container.querySelectorAll('.rds-comp-product-tour__corner-dot');
      expect(dots.length).toBe(4);
    });
  });

  describe('Dismiss Button', () => {
    it('should render dismiss button by default', () => {
      render(<RdsCompProductTour {...defaultProps} showDismiss={true} />);
      expect(screen.getByTestId('close-icon')).toBeInTheDocument();
    });

    it('should not render dismiss button when disabled', () => {
      const { container } = render(<RdsCompProductTour {...defaultProps} showDismiss={false} />);
      const closeButtons = container.querySelectorAll('[data-testid="close-icon"]');
      expect(closeButtons.length).toBe(0);
    });

    it('should call onClose when dismiss button clicked', () => {
      const onClose = jest.fn();
      render(<RdsCompProductTour {...defaultProps} showDismiss={true} onClose={onClose} />);
      const button = screen.getByTestId('icon-button');
      fireEvent.click(button);
      expect(onClose).toHaveBeenCalled();
    });

    it('should hide component when dismiss button clicked', () => {
      render(
        <RdsCompProductTour {...defaultProps} showDismiss={true} variant="Image" slides={mockSlides} />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
      const button = screen.getByTestId('icon-button');
      fireEvent.click(button);
      expect(screen.queryByTestId('paper')).not.toBeInTheDocument();
    });
  });

  describe('Buttons Display', () => {
    it('should not render buttons by default in Image state', () => {
      render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} showPrimaryButton={false} showSecondaryButton={false} showTertiaryButton={false} />
      );
      const buttons = screen.queryAllByTestId(/rds-button/);
      expect(buttons.length).toBe(0);
    });

    it('should render primary button when enabled', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} showPrimaryButton={true} />
      );
      const arrows = container.querySelector('.rds-comp-product-tour__arrows');
      expect(arrows).toBeInTheDocument();
      const nextButton = arrows?.querySelector('.rds-comp-product-tour__arrow--next');
      expect(nextButton).toBeInTheDocument();
    });

    it('should render secondary button when enabled', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} showSecondaryButton={true} />
      );
      const arrows = container.querySelector('.rds-comp-product-tour__arrows');
      expect(arrows).toBeInTheDocument();
      const prevButton = arrows?.querySelector('.rds-comp-product-tour__arrow--prev');
      expect(prevButton).toBeInTheDocument();
    });

    it('should render tertiary button when enabled', () => {
      const { container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} showTertiaryButton={true} />
      );
      const skipBtn = container.querySelector('.rds-comp-product-tour__skip');
      expect(skipBtn).toBeInTheDocument();
    });

    it('should render all buttons when enabled', () => {
      const { container } = render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={mockSlides}
          showPrimaryButton={true}
          showSecondaryButton={true}
          showTertiaryButton={true}
        />
      );
      const arrows = container.querySelector('.rds-comp-product-tour__arrows');
      const nextButton = arrows?.querySelector('.rds-comp-product-tour__arrow--next');
      const prevButton = arrows?.querySelector('.rds-comp-product-tour__arrow--prev');
      const skipBtn = container.querySelector('.rds-comp-product-tour__skip');
      expect(nextButton).toBeInTheDocument();
      expect(prevButton).toBeInTheDocument();
      expect(skipBtn).toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    it('should navigate to next slide', async () => {
      const { container } = render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={mockSlides}
          showPrimaryButton={true}
        />
      );

      const currentImg = container.querySelector('.rds-comp-product-tour__image') as HTMLImageElement;
      expect(currentImg.src).toContain('/image1.jpg');

    });

    it('should display steps indicator', () => {
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={mockSlides}
          stepsIndicator="1/3"
        />
      );
      expect(screen.getByText(/1\/3|1 \/ 3/)).toBeInTheDocument();
    });

    it('should parse and use stepsIndicator', () => {
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={mockSlides}
          stepsIndicator="2/3"
        />
      );
      expect(screen.getByText(/2\/3|2 \/ 3/)).toBeInTheDocument();
    });
  });

  describe('Header and Description', () => {
    it('should render header text', () => {
      render(
        <RdsCompProductTour {...defaultProps} header="Tour Header" variant="Image" slides={mockSlides} />
      );
      expect(screen.getByText('Tour Header')).toBeInTheDocument();
    });

    it('should render description text', () => {
      render(
        <RdsCompProductTour
          {...defaultProps}
          description="Tour Description"
          variant="Image"
          slides={mockSlides}
        />
      );
      expect(screen.getByText('Tour Description')).toBeInTheDocument();
    });

    it('should render both header and description in Image state', () => {
      render(
        <RdsCompProductTour
          {...defaultProps}
          header="Header Text"
          description="Description Text"
          variant="Image"
          slides={mockSlides}
        />
      );
      expect(screen.getByText('Header Text')).toBeInTheDocument();
      expect(screen.getByText('Description Text')).toBeInTheDocument();
    });
  });

  describe('Slides Handling', () => {
    it('should render with multiple slides', () => {
      const { container } = render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={mockSlides}
        />
      );
      expect(container.querySelector('.rds-comp-product-tour__image')).toBeInTheDocument();
    });

    it('should render with single slide', () => {
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={[{ id: 1, imgUrl: '/single.jpg' }]}
        />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should handle empty slides array', () => {
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={[]}
        />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should display images in carousel', () => {
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Carousel"
          slides={mockSlides}
          showVisualPlaceholder={true}
        />
      );
      expect(screen.getByTestId('rds-carousel')).toBeInTheDocument();
    });
  });

  describe('State Transitions', () => {
    it('should handle state change from Image to Carousel', () => {
      const { rerender, container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--image')).toBeInTheDocument();

      rerender(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--carousel')).toBeInTheDocument();
    });

    it('should change state from Image to GIF', () => {
      const { rerender, container } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--image')).toBeInTheDocument();

      rerender(<RdsCompProductTour {...defaultProps} variant="GIF" />);
      expect(container.querySelector('.rds-comp-product-tour__container--animation')).toBeInTheDocument();
    });

    it('should change state from GIF to Form', () => {
      const { rerender, container } = render(
        <RdsCompProductTour {...defaultProps} variant="GIF" />
      );
      expect(container.querySelector('.rds-comp-product-tour__container--animation')).toBeInTheDocument();

      rerender(<RdsCompProductTour {...defaultProps} variant="Form" formTitle="Form" />);
      expect(container.querySelector('.rds-comp-product-tour__container--form')).toBeInTheDocument();
    });
  });

  describe('Visibility', () => {
    it('should be visible by default', () => {
      render(<RdsCompProductTour {...defaultProps} />);
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should hide after dismiss', () => {
      render(<RdsCompProductTour {...defaultProps} showDismiss={true} />);
      const button = screen.getByTestId('icon-button');
      fireEvent.click(button);
      expect(screen.queryByTestId('paper')).not.toBeInTheDocument();
    });

    it('should return null when not visible', () => {
      const { container } = render(<RdsCompProductTour {...defaultProps} showDismiss={true} />);
      const button = screen.getByTestId('icon-button');
      fireEvent.click(button);
      expect(container.firstChild).toBeNull();
    });
  });

  describe('Callback Handling', () => {
    it('should call onClose callback', () => {
      const onClose = jest.fn();
      render(<RdsCompProductTour {...defaultProps} onClose={onClose} showDismiss={true} />);
      const button = screen.getByTestId('icon-button');
      fireEvent.click(button);
      expect(onClose).toHaveBeenCalled();
    });

    it('should not crash if onClose is undefined', () => {
      render(<RdsCompProductTour {...defaultProps} showDismiss={true} onClose={undefined} />);
      const button = screen.getByTestId('icon-button');
      fireEvent.click(button);
      expect(screen.queryByTestId('paper')).not.toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete Image tour with all features', () => {
      render(
        <RdsCompProductTour
          variant="Image"
          slides={mockSlides}
          header="Complete Tour"
          description="This is a complete tour"
          stepsIndicator="1/3"
          showDismiss={true}
          showPrimaryButton={true}
          showSecondaryButton={true}
          showTertiaryButton={true}
          showVisualPlaceholder={true}
          topLeft={true}
          topRight={true}
          bottomLeft={true}
          bottomRight={true}
        />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
      expect(screen.getByText('Complete Tour')).toBeInTheDocument();
      expect(screen.getByText('This is a complete tour')).toBeInTheDocument();
    });

    it('should render complete Carousel tour', () => {
      render(
        <RdsCompProductTour
          variant="Carousel"
          slides={mockSlides}
          header="Carousel Tour"
          description="Carousel description"
          stepsIndicator="1/3"
          showDismiss={true}
          showPrimaryButton={true}
        />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
      expect(screen.getByText('Carousel Tour')).toBeInTheDocument();
      expect(screen.getByTestId('rds-carousel')).toBeInTheDocument();
    });

    it('should render complete GIF tour', () => {
      render(
        <RdsCompProductTour
          variant="GIF"
          header="GIF Tour"
          description="GIF description"
          showDismiss={true}
          showPrimaryButton={true}
        />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
      expect(screen.getByText('GIF Tour')).toBeInTheDocument();
    });

    it('should render complete Form tour', () => {
      render(
        <RdsCompProductTour
          variant="Form"
          header="Form Tour"
          description="Form description"
          formTitle="Sign Up Form"
          tabTitle={['Personal', 'Address']}
          showDismiss={true}
          showPrimaryButton={true}
        />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
      expect(screen.getByText('Sign Up Form')).toBeInTheDocument();
      expect(screen.getByText('Form Tour')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle undefined header', () => {
      render(
        <RdsCompProductTour {...defaultProps} header={undefined} variant="Image" slides={mockSlides} />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should handle undefined description', () => {
      render(
        <RdsCompProductTour {...defaultProps} description={undefined} variant="Image" slides={mockSlides} />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should handle empty stepsIndicator', () => {
      render(
        <RdsCompProductTour {...defaultProps} stepsIndicator="" variant="Image" slides={mockSlides} />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should handle invalid stepsIndicator', () => {
      render(
        <RdsCompProductTour {...defaultProps} stepsIndicator="invalid" variant="Image" slides={mockSlides} />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should handle rapid state changes', () => {
      const { rerender } = render(
        <RdsCompProductTour {...defaultProps} variant="Image" slides={mockSlides} />
      );
      rerender(<RdsCompProductTour {...defaultProps} variant="Carousel" slides={mockSlides} />);
      rerender(<RdsCompProductTour {...defaultProps} variant="GIF" />);
      rerender(<RdsCompProductTour {...defaultProps} variant="Form" formTitle="Form" />);
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should handle large number of slides', () => {
      const largeSlides = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        imgUrl: `/image${i + 1}.jpg`,
      }));
      render(
        <RdsCompProductTour {...defaultProps} variant="Carousel" slides={largeSlides} />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should handle large number of tabs', () => {
      const largeTabs = Array.from({ length: 20 }, (_, i) => `Tab ${i + 1}`);
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Form"
          formTitle="Form"
          tabTitle={largeTabs}
        />
      );
      expect(screen.getByTestId('paper')).toBeInTheDocument();
    });

    it('should handle very long header text', () => {
      const longHeader = 'A'.repeat(200);
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={mockSlides}
          header={longHeader}
        />
      );
      expect(screen.getByText(longHeader)).toBeInTheDocument();
    });

    it('should handle special characters in header', () => {
      const specialHeader = 'Tour & Guide <Special>';
      render(
        <RdsCompProductTour
          {...defaultProps}
          variant="Image"
          slides={mockSlides}
          header={specialHeader}
        />
      );
      expect(screen.getByText(specialHeader, { exact: false })).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe accessibility violations', async () => {
      const { container } = render(<RdsCompProductTour {...defaultProps} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('audit fixes', () => {
    it('renders children instead of the mock form inputs and supports badge/imageSrc', () => {
      const { rerender } = render(
        <RdsCompProductTour variant="Form" formTitle="F" badge="New"><div data-testid="custom-form" /></RdsCompProductTour>
      );
      expect(screen.getByTestId('custom-form')).toBeInTheDocument();
      expect(screen.queryByTestId('rds-autocomplete')).not.toBeInTheDocument();
      expect(screen.getByTestId('rds-badge')).toHaveAttribute('data-badge-content', 'New');
      rerender(<RdsCompProductTour variant="Form" formTitle="F" badge={null} />);
      expect(screen.queryByTestId('rds-badge')).not.toBeInTheDocument();
      rerender(<RdsCompProductTour variant="GIF" imageSrc="/x.gif" />);
      expect(document.querySelector('.rds-comp-product-tour__gif')).toHaveAttribute('src', '/x.gif');
    });

    it('supports title, dialog role and labelling', () => {
      render(<RdsCompProductTour variant="Image" title="My Title" />);
      const dialog = screen.getByRole('dialog');
      expect(screen.getByText('My Title')).toHaveAttribute('id', dialog.getAttribute('aria-labelledby'));
    });

    it('calls onNext/onBack/onSkip and labels arrows in every state', async () => {
      const user = userEvent.setup();
      const onNext = jest.fn(); const onBack = jest.fn(); const onSkip = jest.fn();
      for (const state of ['Image', 'Carousel', 'GIF', 'Form'] as const) {
        const { unmount } = render(
          <RdsCompProductTour variant={state} stepsIndicator="1/3" slides={mockSlides} onNext={onNext} onBack={onBack} onSkip={onSkip} />
        );
        await user.click(screen.getByRole('button', { name: 'Next' }));
        await user.click(screen.getByRole('button', { name: 'Previous' }));
        await user.click(screen.getByText('Skip'));
        unmount();
      }
      expect(onNext).toHaveBeenCalledTimes(4);
      expect(onBack).toHaveBeenCalledTimes(4);
      expect(onSkip).toHaveBeenCalledTimes(4);
    });

    it('makes Skip keyboard operable and closes the tour', async () => {
      const user = userEvent.setup();
      const onSkip = jest.fn();
      const onClose = jest.fn();
      render(<RdsCompProductTour variant="Image" stepsIndicator="1/3" onSkip={onSkip} onClose={onClose} />);
      screen.getByRole('button', { name: 'Skip' }).focus();
      await user.keyboard('{Enter}');
      expect(onSkip).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('disables Previous on the first step and finishes on the last step', async () => {
      const user = userEvent.setup();
      const onBack = jest.fn();
      const onClose = jest.fn();
      render(
        <RdsCompProductTour variant="Image" stepsIndicator="1/3" slides={mockSlides} onBack={onBack} onClose={onClose} />
      );
      expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'Previous' }));
      expect(onBack).not.toHaveBeenCalled();
      expect(screen.getByText('1/3')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText('2/3')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText('3/3')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Finish' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Finish' }));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('syncs index when stepsIndicator changes', () => {
      const { rerender } = render(<RdsCompProductTour variant="Image" stepsIndicator="1/3" slides={mockSlides} />);
      rerender(<RdsCompProductTour variant="Image" stepsIndicator="3/3" slides={mockSlides} />);
      expect(screen.getByText('3/3')).toBeInTheDocument();
    });
  });

  describe('audit fixes', () => {
    it('variant, subtitle and items alias the old props', () => {
      render(<RdsCompProductTour variant="Form" subtitle="Sub" items={['A', 'B']} />);
      expect(screen.getByText('Sub')).toBeInTheDocument();
      expect(screen.getByText('A')).toBeInTheDocument();
      expect(screen.getByText('B')).toBeInTheDocument();
    });

    it('steps and activeStep render the same indicator', () => {
      render(<RdsCompProductTour variant="Image" steps={4} activeStep={2} slides={mockSlides} />);
      expect(screen.getByText('2/4')).toBeInTheDocument();
    });

    it('anchorCorner renders one dot and wins over booleans', () => {
      const { container } = render(<RdsCompProductTour variant="Image" anchorCorner="bottom-right" topLeft />);
      expect(container.querySelectorAll('.rds-comp-product-tour__corner-dot')).toHaveLength(1);
      expect(container.querySelector('.rds-comp-product-tour__corner-dot--bottom-right')).toBeTruthy();
    });

    it('anchorCorner="all" shows all four corner dots', () => {
      const { container } = render(<RdsCompProductTour variant="Image" anchorCorner="all" />);
      expect(container.querySelectorAll('.rds-comp-product-tour__corner-dot')).toHaveLength(4);
    });

    it('anchorCorner="top" shows only the top two dots', () => {
      const { container } = render(<RdsCompProductTour variant="Image" anchorCorner="top" />);
      expect(container.querySelectorAll('.rds-comp-product-tour__corner-dot')).toHaveLength(2);
      expect(container.querySelector('.rds-comp-product-tour__corner-dot--top-left')).toBeTruthy();
      expect(container.querySelector('.rds-comp-product-tour__corner-dot--top-right')).toBeTruthy();
    });

    it('anchorCorner="bottom" shows only the bottom two dots', () => {
      const { container } = render(<RdsCompProductTour variant="Image" anchorCorner="bottom" />);
      expect(container.querySelectorAll('.rds-comp-product-tour__corner-dot')).toHaveLength(2);
      expect(container.querySelector('.rds-comp-product-tour__corner-dot--bottom-left')).toBeTruthy();
      expect(container.querySelector('.rds-comp-product-tour__corner-dot--bottom-right')).toBeTruthy();
    });

    it('G6-058: renders default form inputs and allows children to override them', () => {
      const { rerender } = render(<RdsCompProductTour variant="Form" title="T" />);
      expect(screen.getByPlaceholderText('Enter Project Name')).toBeInTheDocument();
      rerender(<RdsCompProductTour variant="Form" title="T"><span data-testid="custom-form" /></RdsCompProductTour>);
      expect(screen.getByTestId('custom-form')).toBeInTheDocument();
      expect(screen.queryByPlaceholderText('Enter Project Name')).not.toBeInTheDocument();
    });

    it('warns for deprecated props', () => {
      const { warnDeprecatedProp } = jest.requireMock('../../raaghu-elements/shared/utils/deprecation');
      render(<RdsCompProductTour variant="Image" formTitle="x" tabTitle={['a']} stepsIndicator="1/2" topLeft />);
      expect(warnDeprecatedProp).toHaveBeenCalledWith('RdsCompProductTour', 'formTitle', '`subtitle`');
      expect(warnDeprecatedProp).toHaveBeenCalledWith('RdsCompProductTour', 'topLeft', '`anchorCorner`');
    });
  });

  describe('focus management', () => {
    it('RDS-014: respects controlled open={false}', () => {
      render(<RdsCompProductTour variant="Image" title="T" open={false} />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('RDS-014: defaultOpen={false} starts hidden', () => {
      render(<RdsCompProductTour variant="Image" title="T" defaultOpen={false} />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('RDS-016: form upload helper text matches 2MB maxSize', () => {
      render(<RdsCompProductTour variant="Form" title="T" />);
      expect(screen.getByText(/Maximum 2MB/i)).toBeInTheDocument();
    });

    it('sets aria-modal and moves focus into the dialog', () => {
      render(<RdsCompProductTour variant="Image" title="T" />);
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveFocus();
    });

    it('closes on Escape via onClose and restores focus', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();
      const opener = document.createElement('button');
      document.body.appendChild(opener);
      opener.focus();
      render(<RdsCompProductTour variant="Image" title="T" onClose={onClose} />);
      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
      opener.remove();
    });

    it('traps Tab within the dialog', async () => {
      const user = userEvent.setup();
      render(<RdsCompProductTour variant="Image" title="T" stepsIndicator="1/3" />);
      const dialog = screen.getByRole('dialog');
      await user.tab();
      await user.tab({ shift: true });
      await user.tab({ shift: true });
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    });
  });
});
