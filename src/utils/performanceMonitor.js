/**
 * Performance Monitor Utility
 * 
 * Helps monitor and optimize component loading performance
 */

class PerformanceMonitor {
  constructor() {
    this.metrics = {
      loadTimes: new Map(),
      cacheHits: 0,
      cacheMisses: 0,
      totalLoads: 0,
    };
  }

  /**
   * Records component load time
   * @param {string} componentName - Name of the component
   * @param {number} loadTime - Time taken to load in ms
   */
  recordLoadTime(componentName, loadTime) {
    this.metrics.loadTimes.set(componentName, loadTime);
    this.metrics.totalLoads++;
  }

  /**
   * Records a cache hit
   */
  recordCacheHit() {
    this.metrics.cacheHits++;
  }

  /**
   * Records a cache miss
   */
  recordCacheMiss() {
    this.metrics.cacheMisses++;
  }

  /**
   * Gets performance statistics
   * @returns {Object} Performance stats
   */
  getStats() {
    const loadTimes = Array.from(this.metrics.loadTimes.values());
    const avgLoadTime = loadTimes.length > 0
      ? loadTimes.reduce((a, b) => a + b, 0) / loadTimes.length
      : 0;
    const maxLoadTime = loadTimes.length > 0 ? Math.max(...loadTimes) : 0;
    const minLoadTime = loadTimes.length > 0 ? Math.min(...loadTimes) : 0;

    const totalCacheOperations = this.metrics.cacheHits + this.metrics.cacheMisses;
    const cacheHitRate = totalCacheOperations > 0
      ? (this.metrics.cacheHits / totalCacheOperations) * 100
      : 0;

    return {
      totalLoads: this.metrics.totalLoads,
      averageLoadTime: avgLoadTime.toFixed(2),
      maxLoadTime: maxLoadTime.toFixed(2),
      minLoadTime: minLoadTime.toFixed(2),
      cacheHits: this.metrics.cacheHits,
      cacheMisses: this.metrics.cacheMisses,
      cacheHitRate: cacheHitRate.toFixed(2) + '%',
    };
  }

  /**
   * Resets all metrics
   */
  reset() {
    this.metrics = {
      loadTimes: new Map(),
      cacheHits: 0,
      cacheMisses: 0,
      totalLoads: 0,
    };
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

/**
 * Performance decorator for component loading
 * @param {Function} loadFunction - Component load function to wrap
 * @returns {Function} Wrapped function with performance tracking
 */
export const withPerformanceTracking = (loadFunction) => {
  return async (...args) => {
    const startTime = performance.now();
    try {
      const result = await loadFunction(...args);
      const loadTime = performance.now() - startTime;
      performanceMonitor.recordLoadTime(args[0] || 'unknown', loadTime);
      return result;
    } catch (error) {
      const loadTime = performance.now() - startTime;
      performanceMonitor.recordLoadTime(args[0] || 'unknown', loadTime);
      throw error;
    }
  };
};

