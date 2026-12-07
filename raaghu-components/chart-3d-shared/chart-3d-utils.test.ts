import { easeOutCubic } from './chart-3d-easing';
import { chart3dColors, prefersReducedMotion, resolveCssColor, toCssSize } from './chart-3d-utils';

describe('resolveCssColor', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('--rds-test-colour');
  });

  it('returns a plain colour unchanged', () => {
    expect(resolveCssColor('#ff0000')).toBe('#ff0000');
    expect(resolveCssColor('rgb(1, 2, 3)')).toBe('rgb(1, 2, 3)');
  });

  it('resolves a var() reference from the document', () => {
    document.documentElement.style.setProperty('--rds-test-colour', '#abcdef');
    expect(resolveCssColor('var(--rds-test-colour)')).toBe('#abcdef');
  });

  it('uses the fallback of var() when the variable is not set', () => {
    expect(resolveCssColor('var(--rds-test-colour, #123456)')).toBe('#123456');
  });
});

describe('chart3dColors', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('--rds-test-colour');
  });

  it('uses the custom colour for each part', () => {
    expect(chart3dColors(2, ['#111111', '#222222'])).toEqual(['#111111', '#222222']);
  });

  it('resolves var() colours', () => {
    document.documentElement.style.setProperty('--rds-test-colour', '#abcdef');
    expect(chart3dColors(1, ['var(--rds-test-colour)'])).toEqual(['#abcdef']);
  });

  it('falls back to the series palette for parts without a colour', () => {
    const colours = chart3dColors(3, ['#111111']);
    expect(colours[0]).toBe('#111111');
    expect(colours[1]).toContain('--rds-chart-series-2');
    expect(colours[2]).toContain('--rds-chart-series-3');
  });

  it('cycles through the palette when there are more parts than colours', () => {
    const colours = chart3dColors(20, undefined);
    expect(colours).toHaveLength(20);
    expect(colours[0]).toBe(colours.find((colour, index) => index > 0 && colour === colours[0]));
  });

  it('returns nothing for no parts', () => {
    expect(chart3dColors(0, undefined)).toEqual([]);
  });
});

describe('prefersReducedMotion', () => {
  const original = window.matchMedia;

  afterEach(() => {
    if (original) window.matchMedia = original;
    else delete (window as Partial<Window>).matchMedia;
  });

  const mock = (matches: boolean) => {
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: matches && query === '(prefers-reduced-motion: reduce)',
    })) as unknown as typeof window.matchMedia;
  };

  it('is true when the user asks for reduced motion', () => {
    mock(true);
    expect(prefersReducedMotion()).toBe(true);
  });

  it('is false when the user does not', () => {
    mock(false);
    expect(prefersReducedMotion()).toBe(false);
  });

  it('is false where matchMedia is missing', () => {
    delete (window as Partial<Window>).matchMedia;
    expect(prefersReducedMotion()).toBe(false);
  });

  it('is false on the server, where there is no window', () => {
    const windowSpy = jest.spyOn(globalThis, 'window', 'get').mockReturnValue(undefined as never);
    try {
      expect(prefersReducedMotion()).toBe(false);
    } finally {
      windowSpy.mockRestore();
    }
  });
});

describe('toCssSize', () => {
  it('turns a number into px', () => {
    expect(toCssSize(120)).toBe('120px');
    expect(toCssSize(0)).toBe('0px');
  });

  it('passes a CSS length through unchanged', () => {
    expect(toCssSize('50vh')).toBe('50vh');
    expect(toCssSize('80%')).toBe('80%');
  });

  it('leaves an unset size unset', () => {
    expect(toCssSize(undefined)).toBeUndefined();
  });
});

describe('easeOutCubic', () => {
  it('starts at 0 and ends at 1', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
  });

  it('is fast at the start and gentle at the end', () => {
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });

  it('clamps progress outside 0..1 and rises monotonically', () => {
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
    const steps = Array.from({ length: 11 }, (_, i) => easeOutCubic(i / 10));
    steps.slice(1).forEach((value, i) => expect(value).toBeGreaterThanOrEqual(steps[i]));
  });
});
