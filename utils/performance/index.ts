/**
 * Performance monitoring and optimization utilities for Raaghu Design System
 */

export interface PerformanceMetrics {
  componentName: string;
  renderTime: number;
  duration: number;
  timestamp: number;
}

const MAX_METRICS = 500;

const isProduction = () =>
  typeof process !== 'undefined' && process.env?.NODE_ENV === 'production';

export class PerformanceMonitor {
  private static metrics: PerformanceMetrics[] = [];
  private static isEnabled = !isProduction();

  static enable(): void {
    this.isEnabled = !isProduction();
  }

  static disable(): void {
    this.isEnabled = false;
  }

  static recordMetric(componentName: string, duration: number): void {
    if (!this.isEnabled) return;

    const metric: PerformanceMetrics = {
      componentName,
      renderTime: performance.now(),
      duration,
      timestamp: Date.now(),
    };

    this.metrics.push(metric);
    if (this.metrics.length > MAX_METRICS) {
      this.metrics.splice(0, this.metrics.length - MAX_METRICS);
    }

    if (duration > 16 && !isProduction()) {
      console.warn(`Slow render detected: ${componentName} took ${duration}ms`);
    }
  }

  static getMetrics(): PerformanceMetrics[] {
    return [...this.metrics];
  }

  static clearMetrics(): void {
    this.metrics = [];
  }

  static getAverageRenderTime(componentName: string): number {
    const componentMetrics = this.metrics.filter(m => m.componentName === componentName);
    if (componentMetrics.length === 0) return 0;
    
    const total = componentMetrics.reduce((sum, m) => sum + m.duration, 0);
    return total / componentMetrics.length;
  }

  static getSlowComponents(threshold = 16): string[] {
    const slowComponents = new Set<string>();
    
    this.metrics.forEach(metric => {
      if (metric.duration > threshold) {
        slowComponents.add(metric.componentName);
      }
    });
    
    return Array.from(slowComponents);
  }
}

export class BundleSizeAnalyzer {
  static async analyzeComponent(_componentName: string): Promise<number> {
    const mockSize = 25000;
    return new Promise((resolve) => {
      setTimeout(() => resolve(mockSize), 100);
    });
  }

  static async getBundleSizeReport(): Promise<Record<string, number>> {
    const components = [
      'RdsButton', 'RdsCard', 'RdsModal', 'RdsTable', 'RdsForm'
    ];
    
    const report: Record<string, number> = {};
    
    for (const component of components) {
      report[component] = await this.analyzeComponent(component);
    }
    
    return report;
  }
}

export class MemoryLeakDetector {
  private static observers: Set<MutationObserver> = new Set();
  private static eventListeners: Set<() => void> = new Set();
  private static timers: Set<number> = new Set();

  static trackObserver(observer: MutationObserver): void {
    this.observers.add(observer);
  }

  static trackEventListener(cleanup: () => void): void {
    this.eventListeners.add(cleanup);
  }

  static trackTimer(timer: number): void {
    this.timers.add(timer);
  }

  static cleanup(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers.clear();

    this.eventListeners.forEach(cleanup => cleanup());
    this.eventListeners.clear();

    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();
  }

  static getActiveResourceCount(): number {
    return this.observers.size + this.eventListeners.size + this.timers.size;
  }
}

export class PerformanceTimingUtils {
  private static timers: Map<string, number> = new Map();

  static startTimer(name: string): void {
    this.timers.set(name, performance.now());
  }

  static endTimer(name: string): number {
    const startTime = this.timers.get(name);
    if (!startTime) {
      console.warn(`Timer '${name}' was not started`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.timers.delete(name);
    
    PerformanceMonitor.recordMetric(name, duration);
    return duration;
  }
}

export default {
  PerformanceMonitor,
  BundleSizeAnalyzer,
  MemoryLeakDetector,
  PerformanceTimingUtils,
};
