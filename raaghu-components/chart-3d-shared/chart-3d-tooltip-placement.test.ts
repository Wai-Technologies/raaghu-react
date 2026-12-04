import { placeChart3DTooltip, type Chart3DTooltipInput } from './chart-3d-tooltip-placement';

const OFFSET = 10;

const input = (overrides: Partial<Chart3DTooltipInput> = {}): Chart3DTooltipInput => ({
  anchorLeft: 200,
  anchorRight: 300,
  anchorY: 100,
  preferred: 'right',
  areaLeft: 0,
  areaTop: 0,
  containerWidth: 600,
  tooltipWidth: 100,
  tooltipHeight: 40,
  offset: OFFSET,
  ...overrides,
});

describe('placeChart3DTooltip', () => {
  describe('Sides', () => {
    it('puts the tooltip right of the target when it fits', () => {
      const placement = placeChart3DTooltip(input());
      expect(placement.side).toBe('right');
      expect(placement.left).toBe(300 + OFFSET);
    });

    it('puts the tooltip left of the target when that side is preferred and fits', () => {
      const placement = placeChart3DTooltip(input({ preferred: 'left' }));
      expect(placement.side).toBe('left');
      expect(placement.left).toBe(200 - OFFSET - 100);
    });

    it('flips to the left when the right side runs out of the container', () => {
      const placement = placeChart3DTooltip(input({ anchorRight: 560 }));
      expect(placement.side).toBe('left');
      expect(placement.left).toBe(200 - OFFSET - 100);
    });

    it('flips to the right when the left side runs out of the container', () => {
      const placement = placeChart3DTooltip(input({ preferred: 'left', anchorLeft: 50 }));
      expect(placement.side).toBe('right');
      expect(placement.left).toBe(300 + OFFSET);
    });

    it('stays on the preferred side when it runs out and flipping is off', () => {
      const placement = placeChart3DTooltip(input({ anchorRight: 560, flip: false }));
      expect(placement.side).toBe('right');
      expect(placement.left).toBe(600 - 100);
    });

    it('goes under the drawing, not to the other side, when flipping is off and the preferred side runs out', () => {
      const placement = placeChart3DTooltip(
        input({ anchorRight: 560, flip: false, below: { y: 300, centreX: 300 } }),
      );
      expect(placement.side).toBe('bottom');
    });

    it('still flips when flipping is on, which is the default', () => {
      const placement = placeChart3DTooltip(input({ anchorRight: 560, flip: true }));
      expect(placement.side).toBe('left');
    });

    it('counts the left edge of the chart area inside the container', () => {
      const placement = placeChart3DTooltip(input({ areaLeft: 80, anchorRight: 300 }));
      expect(placement.left).toBe(80 + 300 + OFFSET);
    });

    it('counts the left edge of the chart area when deciding whether a side fits', () => {
      const fits = placeChart3DTooltip(input({ areaLeft: 100, anchorRight: 380 }));
      expect(fits.side).toBe('right');
      const doesNot = placeChart3DTooltip(input({ areaLeft: 100, anchorRight: 400 }));
      expect(doesNot.side).toBe('left');
    });

    it('accepts a tooltip that fits exactly', () => {
      const placement = placeChart3DTooltip(input({ anchorRight: 600 - OFFSET - 100 }));
      expect(placement.side).toBe('right');
      expect(placement.left + 100).toBe(600);
    });
  });

  describe('Vertical position', () => {
    it('centres the tooltip on the target by default', () => {
      const placement = placeChart3DTooltip(input({ anchorY: 100, tooltipHeight: 40 }));
      expect(placement.top).toBe(80);
      expect(placement.arrow).toBe(20);
    });

    it('hangs the tooltip below a target at the bottom of its object', () => {
      const placement = placeChart3DTooltip(input({ lean: 1, anchorY: 100, tooltipHeight: 40 }));
      expect(placement.top).toBe(100);
      expect(placement.arrow).toBe(OFFSET);
    });

    it('lifts the tooltip above a target at the top of its object', () => {
      const placement = placeChart3DTooltip(input({ lean: -1, anchorY: 100, tooltipHeight: 40 }));
      expect(placement.top).toBe(60);
      expect(placement.arrow).toBe(40 - OFFSET);
    });

    it('adds the top of the chart area', () => {
      const placement = placeChart3DTooltip(input({ areaTop: 60, anchorY: 100, tooltipHeight: 40 }));
      expect(placement.top).toBe(60 + 100 - 20);
      expect(placement.arrow).toBe(20);
    });

    it('never puts the tooltip above the container, and moves the arrow to keep pointing at the target', () => {
      const placement = placeChart3DTooltip(input({ anchorY: 5, tooltipHeight: 40 }));
      expect(placement.top).toBe(0);
      expect(placement.arrow).toBe(OFFSET);
    });

    it('keeps the arrow away from the corners', () => {
      const placement = placeChart3DTooltip(input({ lean: 1, anchorY: 100, tooltipHeight: 40 }));
      expect(placement.arrow).toBeGreaterThanOrEqual(OFFSET);
      expect(placement.arrow).toBeLessThanOrEqual(40 - OFFSET);
    });
  });

  describe('Clamping', () => {
    it('keeps a tooltip inside the container when it fits on neither side and has nowhere else to go', () => {
      const placement = placeChart3DTooltip(input({ tooltipWidth: 580, anchorLeft: 290, anchorRight: 310 }));
      expect(placement.left).toBeGreaterThanOrEqual(0);
      expect(placement.left + 580).toBeLessThanOrEqual(600);
    });

    it('stays at the left edge when the tooltip is wider than the container', () => {
      const placement = placeChart3DTooltip(input({ tooltipWidth: 700 }));
      expect(placement.left).toBe(0);
    });
  });

  describe('Below the drawing', () => {
    const narrow = (overrides: Partial<Chart3DTooltipInput> = {}) =>
      input({
        containerWidth: 343,
        areaLeft: 60,
        anchorLeft: 70,
        anchorRight: 150,
        anchorY: 50,
        tooltipWidth: 130,
        below: { y: 180, centreX: 110 },
        ...overrides,
      });

    it('goes under the drawing when it fits on neither side', () => {
      const placement = placeChart3DTooltip(narrow({ anchorRight: 220 }));
      expect(placement.side).toBe('bottom');
      expect(placement.top).toBe(180 + OFFSET);
    });

    it('centres the tooltip on the drawing', () => {
      const placement = placeChart3DTooltip(narrow({ anchorRight: 220 }));
      expect(placement.left).toBe(60 + 110 - 130 / 2);
    });

    it('points the arrow up at the middle of the drawing', () => {
      const placement = placeChart3DTooltip(narrow({ anchorRight: 220 }));
      expect(placement.arrow).toBe(130 / 2);
    });

    it('keeps the tooltip inside the container and moves the arrow with the drawing', () => {
      const placement = placeChart3DTooltip(narrow({ anchorRight: 220, areaLeft: 0, below: { y: 180, centreX: 20 } }));
      expect(placement.left).toBe(0);
      expect(placement.arrow).toBe(OFFSET + 10);
      const right = placeChart3DTooltip(narrow({ anchorRight: 220, below: { y: 180, centreX: 300 } }));
      expect(right.left + 130).toBe(343);
    });

    it('keeps the arrow away from the corners', () => {
      const placement = placeChart3DTooltip(narrow({ anchorRight: 220, areaLeft: 0, below: { y: 180, centreX: 2 } }));
      expect(placement.arrow).toBe(OFFSET);
    });

    it('still prefers a side that fits', () => {
      const placement = placeChart3DTooltip(narrow({ anchorRight: 100, containerWidth: 600 }));
      expect(placement.side).toBe('right');
    });

    it('does not go below when the other side fits', () => {
      const placement = placeChart3DTooltip(narrow({ anchorLeft: 250, anchorRight: 340, containerWidth: 343, areaLeft: 0 }));
      expect(placement.side).toBe('left');
    });

    it('is not used when no position below is given', () => {
      const placement = placeChart3DTooltip(narrow({ anchorRight: 220, below: undefined }));
      expect(placement.side).not.toBe('bottom');
    });
  });
});
