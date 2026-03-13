import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 🚀 OPTIMIZED: Bundle configuration for production performance
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  // 🚀 OPTIMIZED: Keep console.logs for debugging (removed esbuild drop)
  build: {
    // 🚀 Advanced bundle optimization
    rollupOptions: {
      output: {
        manualChunks: {
          // Split large vendor libraries
          stripe: ['@stripe/stripe-js', '@stripe/react-stripe-js'],
          socketio: ['socket.io-client'],
          // Split UI components
          'ui-components': ['lucide-react'],
          // Split services
          services: [
            './src/services/authService.ts',
            './src/services/notificationService.ts',
            './src/services/websocketService.ts'
          ]
        }
      }
    },
    // 🚀 Production optimizations
    minify: 'esbuild', // Faster than terser and built-in
    // Enable CSS code splitting
    cssCodeSplit: true,
    // Increase chunk size warning limit for better splitting
    chunkSizeWarningLimit: 1000,
  },
  // 🚀 Development optimizations
  server: {
    hmr: {
      overlay: false, // Disable error overlay for better performance
    },
  },
});
