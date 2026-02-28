require('dotenv').config();
const fastify = require('fastify')({ 
  logger: true,
  disableRequestLogging: false // Set to true in production for extreme performance
});

// Register Plugins for Database and Cache
// These allow you to use fastify.pg and fastify.redis throughout your app
fastify.register(require('@fastify/postgres'), {
  connectionString: `postgres://${process.env.DB_USER}:${process.env.DB_PASS}@${process.env.DB_HOST}:5432/${process.env.DB_NAME}`
});

fastify.register(require('@fastify/redis'), { 
  host: process.env.REDIS_HOST || 'cache',
  port: 6379 
});

fastify.register(require('@fastify/multipart'));

// Routes
const uploadRoutes = require('./routes/upload');
const downloadRoutes = require('./routes/download');

// --- Origin Shielding Middleware ---
fastify.addHook('preHandler', async (request, reply) => {
  const originSecret = request.headers['x-origin-secret'];
  if (request.url.startsWith('/assets')) {
    if (originSecret !== process.env.CDN_SECRET) {
      return reply.code(403).send({ error: 'Direct origin access forbidden' });
    }
  }
});

// --- Health Check Route ---
// Verifies API, Database, and Redis connectivity in one call
fastify.get('/health', async (request, reply) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {}
  };

  try {
    // Check Database
    await fastify.pg.query('SELECT 1');
    health.services.database = 'connected';

    // Check Redis
    await fastify.redis.ping();
    health.services.cache = 'connected';

    return health;
  } catch (err) {
    health.status = 'unhealthy';
    health.error = err.message;
    return reply.status(503).send(health);
  }
});

// Register Business Logic Routes
fastify.register(uploadRoutes);
fastify.register(downloadRoutes);

const start = async () => {
  try {
    // host '0.0.0.0' is essential for Docker access
    await fastify.listen({ port: 3000, host: '0.0.0.0' });
    console.log("🚀 Edge API Gateway is online at port 3000");
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();