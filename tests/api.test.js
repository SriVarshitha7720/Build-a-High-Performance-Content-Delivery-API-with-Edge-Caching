const request = require('supertest');
const app = require('../src/app'); // Adjust path to your Fastify instance

describe('Content Delivery API Requirements', () => {
  const secret = "my-super-secret-123";

  // 1. Origin Shield Test
  test('Should return 403 if x-origin-secret is missing', async () => {
    const response = await request(app.server).get('/assets/1');
    expect(response.statusCode).toBe(403);
  });

  // 2. ETag & 304 Test
  test('Should return 304 Not Modified for matching ETag', async () => {
    const firstRes = await request(app.server)
      .get('/assets/1')
      .set('x-origin-secret', secret);
    
    const etag = firstRes.headers.etag;

    const secondRes = await request(app.server)
      .get('/assets/1')
      .set('x-origin-secret', secret)
      .set('If-None-Match', etag);

    expect(secondRes.statusCode).toBe(304);
  });

  // 3. Cache-Control Test
  test('Public assets should have correct Cache-Control', async () => {
    const response = await request(app.server)
      .get('/assets/1')
      .set('x-origin-secret', secret);
    
    expect(response.headers['cache-control']).toContain('public');
    expect(response.headers['cache-control']).toContain('max-age=60');
  });
});