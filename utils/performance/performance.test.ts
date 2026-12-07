import { PerformanceMonitor } from './index';

describe('PerformanceMonitor', () => {
  beforeEach(() => {
    PerformanceMonitor.enable();
    PerformanceMonitor.clearMetrics();
  });

  it('caps stored metrics at 500', () => {
    for (let i = 0; i < 600; i++) PerformanceMonitor.recordMetric('C', 1);
    expect(PerformanceMonitor.getMetrics()).toHaveLength(500);
  });

  it('does not warn in production', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const env = process.env.NODE_ENV;
    (process.env as any).NODE_ENV = 'production';
    PerformanceMonitor.recordMetric('Slow', 100);
    (process.env as any).NODE_ENV = env;
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
