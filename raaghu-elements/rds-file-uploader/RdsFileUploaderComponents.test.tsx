import React from 'react';
import { render, fireEvent, renderHook, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
  RdsDropZoneDefault,
  RdsDropZoneSideIcon,
  RdsDropZoneWithButton,
  RdsFileList,
  useFileUploader,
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

describe('useFileUploader audit fixes', () => {
  const make = (name: string, size = 10, type = 'text/plain') => new File([new Uint8Array(size)], name, { type });
  const dropEvent = (files: File[]) => ({ preventDefault: jest.fn(), dataTransfer: { files } }) as unknown as React.DragEvent;
  const base = { maxSize: 1000, maxFiles: 2, isMandatory: false };

  it('ignores drops when disabled', () => {
    const onFilesChange = jest.fn();
    const { result } = renderHook(() => useFileUploader({ ...base, disabled: true, onFilesChange }));
    act(() => result.current.handleDrop(dropEvent([make('a.txt')])));
    expect(onFilesChange).not.toHaveBeenCalled();
  });

  it('flags files that do not match accept', () => {
    const { result } = renderHook(() => useFileUploader({ ...base, accept: '.png,image/*' }));
    act(() => result.current.handleDrop(dropEvent([make('a.txt'), make('b.png', 10, 'image/png')])));
    expect(result.current.files[0].error).toBe('File type is not allowed');
    expect(result.current.files[1].error).toBeUndefined();
  });

  it('shows an error for files beyond maxFiles', () => {
    const { result } = renderHook(() => useFileUploader({ ...base }));
    act(() => result.current.handleDrop(dropEvent([make('a'), make('b'), make('c')])));
    expect(result.current.files).toHaveLength(3);
    expect(result.current.files[2].error).toBe('Maximum 2 files allowed');
  });

  it('keeps distinct React keys for same-named, same-sized files', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const files = [{ file: make('a'), progress: 0 }, { file: make('a'), progress: 0 }];
    render(<RdsFileList files={files} isUploading={false} removeFile={jest.fn()} formatFileSize={() => '10'} />);
    expect(spy.mock.calls.some((c) => String(c[0]).includes('same key'))).toBe(false);
    spy.mockRestore();
  });

  it('warns that onUpload is deprecated', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    renderHook(() => useFileUploader({ ...base, onUpload: jest.fn() }));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('onUpload'));
    warn.mockRestore();
  });

  it('drop zones ignore onDrop while disabled', () => {
    const onDrop = jest.fn();
    const { container } = render(<RdsDropZoneDefault {...baseProps} disabled onDrop={onDrop} />);
    fireEvent.drop(container.firstChild as Element);
    expect(onDrop).not.toHaveBeenCalled();
  });
});
