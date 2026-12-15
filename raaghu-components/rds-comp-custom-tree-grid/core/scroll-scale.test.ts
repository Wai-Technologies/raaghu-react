import { createScrollScale, DEFAULT_MAX_SCROLL_HEIGHT } from './scroll-scale';

describe('createScrollScale (not scaled)', () => {
  const s = createScrollScale(10_000);

  it('maps one to one', () => {
    expect(s.scaled).toBe(false);
    expect(s.virtualSize).toBe(10_000);
    expect(s.physicalSize).toBe(10_000);
    expect(s.toVirtual(250, 400)).toBe(250);
    expect(s.toPhysical(250, 400)).toBe(250);
  });

  it('never returns negative positions', () => {
    expect(s.toVirtual(-5, 400)).toBe(0);
    expect(s.toPhysical(-5, 400)).toBe(0);
  });

  it('computes the largest virtual top', () => {
    expect(s.maxVirtual(400)).toBe(9_600);
    expect(s.maxVirtual(-10)).toBe(10_000);
    expect(createScrollScale(100).maxVirtual(400)).toBe(0);
  });

  it('treats a negative size as empty and the exact cap as unscaled', () => {
    expect(createScrollScale(-10).virtualSize).toBe(0);
    expect(createScrollScale(DEFAULT_MAX_SCROLL_HEIGHT).scaled).toBe(false);
  });
});

describe('createScrollScale (scaled)', () => {
  const s = createScrollScale(1_000_000, 100_000);
  const viewport = 1_000;

  it('caps the physical height', () => {
    expect(s.scaled).toBe(true);
    expect(s.virtualSize).toBe(1_000_000);
    expect(s.physicalSize).toBe(100_000);
  });

  it('maps the ends and the middle proportionally', () => {
    expect(s.toVirtual(0, viewport)).toBe(0);
    expect(s.toVirtual(99_000, viewport)).toBeCloseTo(999_000);
    expect(s.toVirtual(49_500, viewport)).toBeCloseTo(499_500);
    expect(s.toPhysical(0, viewport)).toBe(0);
    expect(s.toPhysical(999_000, viewport)).toBe(99_000);
    expect(s.toPhysical(499_500, viewport)).toBeCloseTo(49_500);
  });

  it('round trips', () => {
    const v = 123_456;
    expect(s.toVirtual(s.toPhysical(v, viewport), viewport)).toBeCloseTo(v);
  });

  it('clamps out of range positions', () => {
    expect(s.toVirtual(-10, viewport)).toBe(0);
    expect(s.toVirtual(500_000, viewport)).toBeCloseTo(999_000);
    expect(s.toPhysical(-10, viewport)).toBe(0);
    expect(s.toPhysical(5_000_000, viewport)).toBe(99_000);
  });

  it('returns 0 when the viewport is as tall as the content', () => {
    expect(s.toVirtual(10, 100_000)).toBe(0);
    expect(s.toVirtual(10, 2_000_000)).toBe(0);
    expect(createScrollScale(1_000_000, 100).toPhysical(10, 5_000_000)).toBe(0);
  });

  it('computes maxVirtual', () => {
    expect(s.maxVirtual(viewport)).toBe(999_000);
  });

  it('keeps the cap at least 1px', () => {
    const t = createScrollScale(10, 0);
    expect(t.scaled).toBe(true);
    expect(t.physicalSize).toBe(1);
  });
});
