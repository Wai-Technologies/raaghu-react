import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
  RdsDropZoneDefault,
  RdsDropZoneSideIcon,
  RdsDropZoneWithButton,
} from './RdsFileUploaderComponents';

// Renders the real drop zones (rds-file-uploader.test.tsx mocks them) to check
// where `placeholderImage` ends up in the DOM.
const baseProps = {
  mode: 'default',
  isDragOver: false,
  disabled: false,
  dragAndDrop: true,
  onDragOver: jest.fn(),
  onDragLeave: jest.fn(),
  onDrop: jest.fn(),
  openFileDialog: jest.fn(),
};

const dropZones = [
  ['RdsDropZoneDefault', RdsDropZoneDefault],
  ['RdsDropZoneSideIcon', RdsDropZoneSideIcon],
  ['RdsDropZoneWithButton', RdsDropZoneWithButton],
] as const;

describe.each(dropZones)('%s placeholderImage', (_name, DropZone) => {
  it('renders the placeholder image inside the drop zone instead of the upload icon', () => {
    const { container } = render(<DropZone {...baseProps} placeholderImage="https://example.com/image.png" />);
    const dropZone = container.querySelector('.rds-file-uploader__drop-zone');
    const img = container.querySelector('img.rds-file-uploader__placeholder-img');

    expect(dropZone).toBeInTheDocument();
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'https://example.com/image.png');
    expect(dropZone).toContainElement(img as HTMLElement);
    expect(container.querySelector('svg.rds-file-uploader__icon')).not.toBeInTheDocument();
  });

  it('shows the upload icon when no placeholder image is given', () => {
    const { container } = render(<DropZone {...baseProps} />);

    expect(container.querySelector('img.rds-file-uploader__placeholder-img')).not.toBeInTheDocument();
    expect(container.querySelector('svg.rds-file-uploader__icon')).toBeInTheDocument();
  });

  it('adds the selected modifier only when selected and not disabled', () => {
    const { container, rerender } = render(<DropZone {...baseProps} selected />);
    expect(container.querySelector('.rds-file-uploader__drop-zone--selected')).toBeInTheDocument();

    rerender(<DropZone {...baseProps} selected disabled />);
    expect(container.querySelector('.rds-file-uploader__drop-zone--selected')).not.toBeInTheDocument();
  });
});
