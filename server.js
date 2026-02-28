const app = require('./src/app');
const PORT = process.env.PORT || 3000;

// Fastify uses an async/await pattern for starting the server
const start = async () => {
  try {
    // You must provide an object with port and host
    // host '0.0.0.0' is required for Docker to expose the service
    await app.listen({ port: parseInt(PORT), host: '0.0.0.0' });
    console.log(`🚀 Edge API running on port ${PORT}`);
  } catch (err) {
    // Uses the built-in Fastify logger to capture startup errors
    app.log.error(err);
    process.exit(1);
  }
};

start();