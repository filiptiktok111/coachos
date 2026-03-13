// 🚀 Notification Optimization Debug Utilities

export const notificationDebug = {
  /**
   * Monitor API requests in console
   */
  startMonitoring() {
    const originalFetch = window.fetch;
    let requestCount = 0;
    const startTime = Date.now();
    
    window.fetch = async (...args) => {
      const url = args[0] as string;
      
      if (url.includes('/api/notifications') && url.includes('/count')) {
        requestCount++;
        const elapsed = (Date.now() - startTime) / 1000;
        console.log(`🔍 [${requestCount}] Notification count API call at ${elapsed.toFixed(1)}s:`, url);
      }
      
      return originalFetch.apply(window, args);
    };
    
    console.log('🚀 Started monitoring notification API requests');
    
    // Return stats function
    return () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const requestsPerMinute = (requestCount / elapsed) * 60;
      console.log(`📊 API Stats after ${elapsed.toFixed(1)}s:`);
      console.log(`   Total requests: ${requestCount}`);
      console.log(`   Requests/minute: ${requestsPerMinute.toFixed(2)}`);
      console.log(`   Expected old rate: ~2 requests/minute (30s interval)`);
      console.log(`   Expected new rate: ~0.2 requests/minute (5min interval)`);
    };
  },

  /**
   * Test cache performance
   */
  async testCache(userId: string) {
    const { countUnreadNotifications } = await import('../services/notificationService');
    
    console.log('🧪 Testing notification cache performance...');
    
    // First call (should hit API)
    const start1 = Date.now();
    const result1 = await countUnreadNotifications(userId);
    const time1 = Date.now() - start1;
    console.log(`📡 First call (API): ${time1}ms`, result1);
    
    // Second call (should hit cache)
    const start2 = Date.now();
    const result2 = await countUnreadNotifications(userId);
    const time2 = Date.now() - start2;
    console.log(`💾 Second call (cache): ${time2}ms`, result2);
    
    console.log(`🚀 Cache speedup: ${(time1/time2).toFixed(1)}x faster`);
    
    return { api: time1, cache: time2, speedup: time1/time2 };
  },

  /**
   * Simulate concurrent requests
   */
  async testDeduplication(userId: string) {
    const { countUnreadNotifications } = await import('../services/notificationService');
    
    console.log('🧪 Testing request deduplication...');
    
    // Make 5 concurrent requests
    const promises = Array(5).fill(null).map((_, i) => {
      console.log(`🚀 Starting concurrent request ${i + 1}`);
      return countUnreadNotifications(userId);
    });
    
    const results = await Promise.all(promises);
    console.log('✅ All concurrent requests completed');
    console.log('📊 Results (should all be identical):', results);
    
    return results;
  }
};

// Make available globally for console testing
if (typeof window !== 'undefined') {
  (window as any).notificationDebug = notificationDebug;
} 