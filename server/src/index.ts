import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createServer } from 'http';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import messageRoutes from './routes/message.routes';
import notificationRoutes from './routes/notification.routes';
import stripeRoutes, { webhookRouter } from './routes/stripe.routes';
import paymentRoutes from './routes/payment.routes';
import adminRoutes from './routes/admin.routes';
import photoRoutes from './routes/photo.routes';
import dashboardRoutes from './routes/dashboard.routes';
import profileRoutes from './routes/profile.routes';
import aiRoutes from './routes/ai.routes';
import exerciseRoutes from './routes/exercise.routes';
import pushRoutes from './routes/push.routes';
import settingsRoutes from './routes/settings.routes';
import WebSocketService from './services/websocket.service';
// We'll implement these routes later
// import planRoutes from './routes/plan.routes';
// import progressRoutes from './routes/progress.routes';

// Load environment variables
dotenv.config();

const app: Express = express();
const port = process.env.PORT || 3000;

// Master list of allowed origins (single source of truth)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'http://localhost:5177',
  'https://fitness-tracker-zeta-six.vercel.app',
  'https://fitness-tracker-five.vercel.app',
  'https://fitness-tracker-filiptiktok111.vercel.app',
  'https://fitness-tracker-q8ehbbv2w-filiptiktok111s-projects.vercel.app',
  'https://newclient.com',
  'https://newclient.com'
];

// NUCLEAR CORS FIX - FIRST MIDDLEWARE - FORCE HEADERS ON EVERYTHING
app.use((req: Request, res: Response, next: any) => {
  const origin = req.headers.origin;
  const allowOrigin = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS,PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With,Accept,Origin');
  res.setHeader('X-CORS-FORCED', 'true');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  next();
});

// Create HTTP server
const httpServer = createServer(app);

// Initialize WebSocket service
let webSocketService: WebSocketService;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "https://api.stripe.com", "https://client-api.onrender.com"],
    },
  },
}));

// 🚀 OPTIMIZATION: Admin status cache to reduce JWT verification overhead
const adminStatusCache = new Map<string, { isAdmin: boolean; expires: number }>();
const ADMIN_CACHE_DURATION = 60000; // 1 minute

const isAdminCached = (token: string): boolean | null => {
  const cached = adminStatusCache.get(token);
  if (cached && Date.now() < cached.expires) {
    return cached.isAdmin;
  }
  adminStatusCache.delete(token); // Remove expired entry
  return null;
};

const cacheAdminStatus = (token: string, isAdmin: boolean): void => {
  adminStatusCache.set(token, {
    isAdmin,
    expires: Date.now() + ADMIN_CACHE_DURATION
  });
};

// Clean up expired cache entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [token, data] of adminStatusCache.entries()) {
    if (now >= data.expires) {
      adminStatusCache.delete(token);
    }
  }
}, 60000); // Clean every minute

// 🚀 OPTIMIZED: Rate limiting DISABLED - No limits for smooth user experience
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 999999, // Unlimited for everyone
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  // Skip rate limiting for EVERYONE
  skip: () => true // Always skip - no rate limiting
});

// Apply rate limiting to all requests
app.use(limiter);

// Auth rate limiting DISABLED - No limits for smooth authentication
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 999999, // Unlimited for everyone
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  // Skip rate limiting for EVERYONE
  skip: () => true // Always skip - no rate limiting
});

// BACKUP CORS SOLUTION - Standard cors package
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like direct API calls) or from allowed origins
    if (!origin || allowedOrigins.includes(origin)) {
      console.log('✅ Standard CORS: Allowing origin:', origin || 'no-origin');
      callback(null, true);
    } else {
      console.log('❌ Standard CORS: Blocking origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin', 'Cache-Control', 'Pragma'],
  exposedHeaders: ['Content-Length', 'X-Foo', 'X-Bar'],
  maxAge: 86400,
  optionsSuccessStatus: 200
}));

// AGGRESSIVE CORS FIX - Override response.end() to ensure headers are ALWAYS set
app.use((req: Request, res: Response, next: any) => {
  const origin = req.headers.origin;

  // Store original end function
  const originalEnd = res.end;
  const originalJson = res.json;
  const originalSend = res.send;

  // Override response methods to ensure CORS headers
  const setCorsHeaders = () => {
    if (!origin || allowedOrigins.includes(origin)) {
      // Always set origin header - use the request origin or wildcard for no origin
      const allowOrigin = origin || 'https://fitness-tracker-zeta-six.vercel.app';
      res.setHeader('Access-Control-Allow-Origin', allowOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS,PATCH');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With,Accept,Origin,Cache-Control,Pragma');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Length,X-Foo,X-Bar');
      res.setHeader('Access-Control-Max-Age', '86400');
      console.log('🔧 CORS headers forced for:', origin || 'no-origin', 'on', req.method, req.url, '-> Allow-Origin:', allowOrigin);
    }
  };

  // Override res.end
  res.end = function (chunk?: any, encoding?: any) {
    setCorsHeaders();
    return originalEnd.call(this, chunk, encoding);
  };

  // Override res.json
  res.json = function (obj: any) {
    setCorsHeaders();
    return originalJson.call(this, obj);
  };

  // Override res.send
  res.send = function (body: any) {
    setCorsHeaders();
    return originalSend.call(this, body);
  };

  // Handle preflight requests immediately
  if (req.method === 'OPTIONS') {
    console.log('✈️ Preflight request for:', req.url, 'from:', origin);
    setCorsHeaders();
    res.status(200).end();
    return;
  }

  next();
});

// Stripe webhook route MUST come before express.json() to receive raw body
app.use('/api/stripe/webhook', webhookRouter);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// 🚀 OPTIMIZED: Conditional logging middleware for performance
app.use((req: Request, res: Response, next: any) => {
  // Only log in development or for errors in production
  if (process.env.NODE_ENV !== 'production') {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  }
  next();
});

// API Routes with rate limiting
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
// Stripe non-webhook routes (webhook route is mounted before JSON middleware)
app.use('/api/stripe', stripeRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/photos', photoRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/exercises', exerciseRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/settings', settingsRoutes);

// Root route
app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'Fitness Tracking API is running with WebSocket support' });
});

// CORS Test route - to verify headers are being set
app.get('/cors-test', (req: Request, res: Response) => {
  // FORCE CORS headers directly in this route
  const reqOrigin = req.headers.origin;
  const corsOrigin = reqOrigin && allowedOrigins.includes(reqOrigin) ? reqOrigin : allowedOrigins[0];
  res.setHeader('Access-Control-Allow-Origin', corsOrigin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS,PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With,Accept,Origin');

  const headers = {
    'access-control-allow-origin': res.getHeader('Access-Control-Allow-Origin'),
    'access-control-allow-credentials': res.getHeader('Access-Control-Allow-Credentials'),
    'access-control-allow-methods': res.getHeader('Access-Control-Allow-Methods'),
    'access-control-allow-headers': res.getHeader('Access-Control-Allow-Headers'),
  };

  res.json({
    message: 'CORS Test Route - FORCED HEADERS',
    timestamp: new Date().toISOString(),
    origin: req.headers.origin,
    corsHeaders: headers,
    allHeaders: Object.fromEntries(Object.entries(res.getHeaders())),
    deploymentTest: 'This should show if new code is deployed'
  });
});

// Test route
app.get('/test', (req: Request, res: Response) => {
  res.json({ message: 'Test route is working' });
});

// Health check route
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    websocket: webSocketService ? 'initialized' : 'not initialized'
  });
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: Function) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  console.log('404 Not Found:', req.method, req.url);
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.url}`
  });
});

// Connect to MongoDB
const connectToDatabase = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI;
    console.log('Attempting to connect to MongoDB...');
    console.log('MongoDB URI exists:', !!mongoURI);

    if (!mongoURI) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoURI);
    console.log('Connected to MongoDB Atlas successfully');

    // Log database connection status
    console.log('MongoDB connection state:', mongoose.connection.readyState);
    console.log('MongoDB connection host:', mongoose.connection.host);
    console.log('MongoDB connection name:', mongoose.connection.name);
  } catch (error: any) {
    console.error('MongoDB connection failed:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
};

// Start server with WebSocket support
const startServer = async () => {
  console.log('Starting server with WebSocket support...');
  console.log('Environment:', process.env.NODE_ENV);
  console.log('Port:', process.env.PORT || 3000);

  await connectToDatabase();

  // Initialize WebSocket service
  webSocketService = new WebSocketService(httpServer);

  // Make WebSocket service available globally
  app.set('webSocketService', webSocketService);

  httpServer.listen(port, () => {
    console.log(`Server running on port ${port}`);
    console.log('WebSocket server initialized');
    console.log('Available routes:');
    console.log('- POST /api/auth/register');
    console.log('- POST /api/auth/login');
    console.log('- GET /api/auth/me');
    console.log('- GET /api/messages/contacts');
    console.log('- GET /api/messages/:userId');
    console.log('- PUT /api/messages/:userId/read');
    console.log('- POST /api/messages');
    console.log('- GET /api/dashboard/:userId');
    console.log('- GET /api/profile/:userId');
    console.log('- GET /api/admin/dashboard');
    console.log('- WebSocket endpoint: /socket.io');
  });
};

// Global error handlers to prevent server crashes from unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection at:', promise, 'reason:', reason);
  // Log but don't crash — the server stays alive for other users
});

process.on('uncaughtException', (error) => {
  console.error('⚠️ Uncaught Exception:', error);
  // Log but don't crash — the server stays alive for other users
});

startServer().catch(err => {
  console.error('Failed to start server:', err);
}); 