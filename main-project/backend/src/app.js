require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');

const { connectMongo } = require('./config/mongodb');
const { connectPostgres } = require('./config/postgres');
const { connectRedis } = require('./config/redis');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const { socketHandler } = require('./services/socketService');
const { authenticate } = require('./middleware/auth');

const { cacheMiddleware } = require('./middleware/cache');
const { auditMiddleware } = require('./middleware/audit');
const { enforcePlan } = require('./middleware/planEnforcement');

// Environment flags (declare before use in config below)
const isTest = process.env.NODE_ENV === 'test';
const isDev = process.env.NODE_ENV === 'development';
const isProd = process.env.NODE_ENV === 'production';

// ── Production boot guard ───────────────────────────────────────────────────
// Refuse to start if critical secrets are missing or obviously weak.
if (isProd) {
  const jwtSecret = process.env.JWT_SECRET || '';
  if (!jwtSecret || jwtSecret.startsWith('your_') || jwtSecret.length < 32) {
    logger.error('FATAL: JWT_SECRET is missing, a placeholder, or too short (<32 chars). Refusing to start in production.');
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    logger.error('FATAL: MONGO_URI is not set. Refusing to start in production.');
    process.exit(1);
  }
  if (process.env.MOCK_DATA === 'true') {
    logger.error('FATAL: MOCK_DATA=true is not allowed in production. Refusing to start.');
    process.exit(1);
  }
}

// Routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const crmRoutes = require('./routes/crm.routes');
const hrRoutes = require('./routes/hr.routes');
const attendanceRoutes = require('./routes/attendance.routes');
const payrollRoutesFactory = require('./routes/payroll.routes');
const operationsRoutes = require('./routes/operations.routes');
const financeRoutes = require('./routes/finance.routes');
const complianceRoutes = require('./routes/compliance.routes');
const aiRoutes = require('./routes/ai.routes');
const reportRoutes = require('./routes/report.routes');
const rosterRoutes = require('./routes/roster.routes');
const faceSignatureRoutes = require('./routes/faceSignature.routes');

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins.length ? allowedOrigins : false,
    credentials: true
  }
});

// ── Security headers ────────────────────────────────────────────────────────
if (isDev || isTest) {
  // Relaxed headers in dev — no CSP to avoid local dev friction
  app.use(helmet({ contentSecurityPolicy: false }));
} else {
  // Production: full CSP + HSTS preload
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ['\'self\''],
        scriptSrc: ['\'self\''],
        styleSrc: ['\'self\'', '\'unsafe-inline\''],
        imgSrc: ['\'self\'', 'data:', 'https:'],
        connectSrc: ['\'self\'', 'https://api.anthropic.com'],
        fontSrc: ['\'self\''],
        objectSrc: ['\'none\''],
        frameAncestors: ['\'none\''],
        upgradeInsecureRequests: [],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));
}

app.use(cors({
  origin: allowedOrigins.length ? allowedOrigins : false,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
}));

// ── Global rate limiting ────────────────────────────────────────────────────
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 10000 : 500,
  message: { error: 'Too many requests. Please try again later.' },
  skip: () => isDev
}));

// ── Body parsing ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());

// ── Input sanitization (order matters: after body parse, before routes) ─────
// Strips MongoDB operator keys ($where, $gt, etc.) from req.body/query/params
app.use(mongoSanitize());
// Prevents HTTP Parameter Pollution (duplicate query params collapsing into arrays)
app.use(hpp());

// ── Logging ─────────────────────────────────────────────────────────────────
if (!isTest) {
  app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));
}

const API = process.env.API_PREFIX || '/api/v1';

// ── Mock data for resilient development ─────────────────────────────────────
app.use(API, require('./middleware/mockData'));

// ── Health check (unauthenticated, minimal info) ────────────────────────────
const healthHandler = (_req, res) => res.json({
  status: 'ok',
  timestamp: new Date().toISOString()
});
app.get('/health', healthHandler);
app.get(`${API}/health`, healthHandler);

// ── Authenticated file serving (replaces unauthenticated express.static) ────
app.get('/uploads/:filename', authenticate, (req, res) => {
  // path.basename prevents directory traversal (e.g. ../../etc/passwd)
  const safeName = path.basename(req.params.filename);
  const filePath = path.resolve(path.join(process.cwd(), 'uploads', safeName));
  const uploadsDir = path.resolve(path.join(process.cwd(), 'uploads'));
  // Extra guard: ensure resolved path stays within uploads/
  if (!filePath.startsWith(uploadsDir + path.sep)) {
    return res.status(400).json({ error: 'Invalid file path' });
  }
  res.sendFile(filePath, err => {
    if (err) res.status(404).json({ error: 'File not found' });
  });
});

// ── API Routes ───────────────────────────────────────────────────────────────
app.use(`${API}/public`, require('./routes/public.routes'));
app.use(`${API}/auth`, authRoutes);
// SSO / OIDC routes (no plan enforcement — used during login before token exists)
app.use(`${API}/sso`, require('./routes/sso.routes'));
// SCIM 2.0 — uses its own bearer auth, not JWT
app.use(`${API}/scim/v2`, require('./routes/scim.routes'));
// Billing — Razorpay webhook uses raw body; mount before JSON body parser affects it
app.use(`${API}/billing`, require('./routes/billing.routes'));
// Plan enforcement — soft-auth so public routes are unaffected
// If a valid JWT is present, sets req.user and enforces plan limits.
// Routes without a token pass through; authenticate() guards them individually.
app.use(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return next();
  authenticate(req, res, () => enforcePlan(req, res, next));
});
app.use(`${API}/users`, userRoutes);
app.use(`${API}/me`, require('./routes/me.routes'));
app.use(`${API}/dashboard`, cacheMiddleware(30), dashboardRoutes);
app.use(`${API}/crm`, crmRoutes);
app.use(`${API}/crm/surveys`, require('./routes/site-survey.routes'));
app.use(`${API}/hr`, auditMiddleware('HR', 'HR_MODIFICATION'), hrRoutes);
app.use(`${API}/attendance`, attendanceRoutes);
if (isTest) {
  // In tests, avoid initializing heavy payroll router; tests create their own router via DI
  app.use(`${API}/payroll`, (_req, _res, next) => next());
} else {
  app.use(`${API}/payroll`, auditMiddleware('PAYROLL', 'PAYROLL_EXECUTION'), payrollRoutesFactory.createRouter ? payrollRoutesFactory.createRouter() : payrollRoutesFactory());
}
app.use(`${API}/operations`, operationsRoutes);
app.use(`${API}/it-operations`, require('./routes/it-operations.routes'));
app.use(`${API}/finance`, financeRoutes);
app.use(`${API}/recruitment`, require('./routes/recruitment.routes'));
app.use(`${API}/helpdesk`, require('./routes/helpdesk.routes'));
app.use(`${API}/analytics`, cacheMiddleware(60), require('./routes/analytics.routes'));
app.use(`${API}/reports`, reportRoutes);
app.use(`${API}/reimbursement`, require('./routes/reimbursement.routes'));
app.use(`${API}/compliance`, complianceRoutes);
app.use(`${API}/sslg`, require('./routes/sslg.routes'));
app.use(`${API}/roster`, rosterRoutes);
app.use(`${API}/transport`, require('./routes/transport.routes'));
app.use(`${API}/vehicles`, require('./routes/vehicle.routes'));
app.use(`${API}/incidents`, require('./routes/incident.routes'));
app.use(`${API}/assets`, require('./routes/asset.routes'));
app.use(`${API}/projects`, require('./routes/project.routes'));
app.use(`${API}/ai`, aiRoutes);
// Face signature endpoints (Backend Face Signature Logic)
app.use(`${API}/face-signatures`, faceSignatureRoutes);
app.use(`${API}/upload`, require('./routes/upload.routes'));
app.use(`${API}/onboarding`, require('./routes/onboarding.routes'));
app.use(`${API}/admin/companies`, require('./routes/admin.companies.routes'));

// ── WebSocket ────────────────────────────────────────────────────────────────
socketHandler(io);

// ── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// ── Error handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

async function bootstrap() {
  const PORT = process.env.PORT || 3000;

  // Start server immediately in development
  if (isDev) {
    server.listen(PORT, () => {
      logger.info(`NKAIZEN API running on port ${PORT} [${process.env.NODE_ENV}] (LITE MODE READY)`);
    });
  }

  try {
    // Skip external service connections in test mode to avoid network handles
    if (isTest) {
      logger.info('Test environment: skipping external service connections');
      return;
    }

    // In development, we don't block the server startup for databases
    const mongoPromise = connectMongo().catch(err => {
      if (!isDev) throw err;
      logger.warn('Continuing without MongoDB (LITE MODE)');
    });

    const postgresPromise = connectPostgres().catch(err => {
      if (!isDev) throw err;
      logger.warn('Continuing without PostgreSQL (LITE MODE)');
    });

    // Redis is non-blocking in development
    connectRedis().catch(_err => {
      logger.warn('Redis connection failed (LITE MODE)');
    });

    if (!isDev) {
      await Promise.all([mongoPromise, postgresPromise]);
      server.listen(PORT, () => {
        logger.info(`NKAIZEN API running on port ${PORT} [production]`);
      });
    }
  } catch (err) {
    logger.error('Bootstrap failed:', err);
    if (!isDev) process.exit(1);
  }
}

bootstrap();

module.exports = { app, io };
