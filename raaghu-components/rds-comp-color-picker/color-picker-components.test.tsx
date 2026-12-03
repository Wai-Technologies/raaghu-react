import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import { ColorPickerSliders, ColorPickerInfo } from './color-picker-components';
import { ColorMode } from './rds-comp-color-picker.types';

jest.mock('./rds-comp-color-picker.scss', () => ({}));

const state = { hex: '#FF0000', rgb: { r: 255, g: 0, b: 0, a: 1 } } as any;

describe('color picker keyboard a11y', () => {
  it('exposes hue and opacity as keyboard sliders', () => {
    const onHue = jest.fn();
    const onAlpha = jest.fn();
    const { container } = render(<ColorPickerSliders selectedColorState={state} handleHueChange={onHue} handleAlphaChange={onAlpha} />);
    const hue = screen.getByRole('slider', { name: 'Hue' });
    const alpha = screen.getByRole('slider', { name: 'Opacity' });
    expect(hue).toHaveAttribute('aria-valuenow', '0');
    expect(alpha).toHaveAttribute('aria-valuenow', '100');
    fireEvent.keyDown(hue, { key: 'ArrowRight' });
    expect(onHue).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(alpha, { key: 'ArrowLeft' });
    expect(onAlpha.mock.calls[0][0].rgb.a).toBeCloseTo(0.99);
    return axe(container).then((r) => expect(r).toHaveNoViolations());
  });

  it('lets the hex input be edited and committed', () => {
    const onHex = jest.fn();
    render(
      <ColorPickerInfo
        colorModeDropdownRef={{ current: null }}
        selectedColorMode={ColorMode.HEX}
        selectedColorState={state}
        showColorModeDropdown={false}
        setShowColorModeDropdown={jest.fn()}
        getColorDisplay={() => '#FF0000'}
        onHexChange={onHex}
      />
    );
    const input = screen.getByLabelText('Hex color value');
    fireEvent.change(input, { target: { value: '#0f0' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onHex).toHaveBeenCalledWith({ hex: '#00FF00' });
    fireEvent.change(input, { target: { value: 'zzz' } });
    fireEvent.blur(input);
    expect(onHex).toHaveBeenCalledTimes(1);
  });
});
