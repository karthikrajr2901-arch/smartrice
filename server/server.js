const express = require('express');
const dns = require('dns');
const cors = require('cors');

// Use reliable public DNS for mongodb+srv:// SRV lookups on Windows
dns.setServers(['8.8.8.8', '1.1.1.1']);
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
require('dotenv').config();

const jwt = require('jsonwebtoken');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const productRoutes = require('./routes/products');
const marketPriceRoutes = require('./routes/marketPrices');
const aiRoutes = require('./routes/ai');
const paymentRoutes = require('./routes/payment');
const seedDefaults = require('./seedDefaults');
const { syncMarketPrices } = require('./services/marketPriceService');
const { addClient } = require('./services/realtimeHub');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

const envFrontendUrls = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = [
  ...envFrontendUrls,
  'http://localhost:5173',
  'http://localhost:5174',
];

// Middleware
app.use(helmet());

app.use(cors({
  origin: (origin, callback) => {
    const cleanOrigin = origin ? origin.replace(/\/+$/, '') : '';
    const isVercelApp = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(cleanOrigin);
    if (!origin || allowedOrigins.includes(cleanOrigin) || isVercelApp) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/market-prices', marketPriceRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/payment', paymentRoutes);

// Real-time Server-Sent Events (SSE) stream
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let userId = null;
  let role = 'guest';
  const token = req.query.token;
  if (token && process.env.JWT_SECRET) {
    try {
      const decoded = jwt.verify(String(token), process.env.JWT_SECRET);
      userId = decoded.userId;
      role = decoded.role || 'user';
    } catch {
      // Connect as guest for public stock updates
    }
  }

  const removeClient = addClient({ res, userId, role });
  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeClient();
  });
});

// Test API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Smart Rice API is running'
  });
});

// Database status API
app.get('/api/db-status', (req, res) => {
  res.json({
    database: mongoose.connection.readyState === 1
      ? 'Connected'
      : 'Disconnected'
  });
});

// Start server after database connection
async function startServer() {
  try {
    if (!MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in .env file');
    }

    await mongoose.connect(MONGODB_URI);

    console.log('MongoDB Connected Successfully!');
    await seedDefaults();

    // Auto-refresh verified government rice prices every 6 hours if API key is configured
    if (process.env.DATA_GOV_API_KEY && process.env.DATA_GOV_API_KEY.trim()) {
      syncMarketPrices().catch((e) => console.error('Initial price sync warning:', e.message));
      setInterval(() => {
        syncMarketPrices().catch((e) => console.error('Scheduled price sync warning:', e.message));
      }, 6 * 60 * 60 * 1000);
    }

    app.listen(PORT, () => {
      console.log(`SMART RICE AI running on port ${PORT}`);
    });

  } catch (error) {
    console.error('Connection Error:', error.message);
    process.exit(1);
  }
}

startServer();