const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getAssetFromDB, knex } = require('../models/db');

const s3 = new S3Client({ 
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
  forcePathStyle: true, 
});

module.exports = async function (fastify) {
  
  // Helper to stream from S3 with correct caching headers
  async function serveS3Content(asset, reply, cacheHeader, isPrivate = false) {
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET || 'assets',
      Key: asset.object_storage_key,
    });

    const { Body, ContentType, ContentLength, LastModified } = await s3.send(command);

    const cacheControl = isPrivate 
      ? 'private, no-store, no-cache, must-revalidate' 
      : 'public, s-maxage=3600, max-age=60';

    return reply
      .header('Content-Type', ContentType)
      .header('Content-Length', ContentLength)
      .header('ETag', asset.etag)
      .header('Last-Modified', LastModified.toUTCString())
      .header('X-Cache', cacheHeader)
      .header('Cache-Control', cacheControl)
      .send(Body);
  }

  // 1. GET /assets/:id - Standard Download with Edge Caching
  // { exposeHeadRoute: false } prevents Fastify from auto-generating a HEAD route
  fastify.get('/assets/:id', { exposeHeadRoute: false }, async (request, reply) => {
    const { id } = request.params;
    const cacheKey = `asset_meta:${id}`;

    try {
      let asset = await fastify.redis.get(cacheKey);
      let cacheHeader = 'HIT';

      if (!asset) {
        cacheHeader = 'MISS';
        asset = await getAssetFromDB(id);
        if (!asset) return reply.code(404).send({ error: 'Not Found' });
        await fastify.redis.set(cacheKey, JSON.stringify(asset), 'EX', 3600);
      } else {
        asset = JSON.parse(asset);
      }

      // ETag Validation for Browser Caching
      if (request.headers['if-none-match'] === asset.etag) {
        return reply.code(304).send();
      }

      return await serveS3Content(asset, reply, cacheHeader, asset.is_private);
    } catch (err) {
      return reply.code(500).send({ error: 'Download failed' });
    }
  });

  // 2. HEAD /assets/:id - Custom HEAD implementation for metadata
  fastify.head('/assets/:id', async (request, reply) => {
    const asset = await getAssetFromDB(request.params.id);
    if (!asset) return reply.code(404).send();

    return reply
      .header('Content-Type', asset.mime_type)
      .header('ETag', asset.etag)
      .header('Cache-Control', 'public, max-age=60')
      .send();
  });

  // 3. GET /assets/private/:token - Requirement: Secure Token Access
  fastify.get('/assets/private/:token', async (request, reply) => {
    const { token } = request.params;

    const tokenRecord = await knex('access_tokens')
      .where({ token })
      .andWhere('expires_at', '>', new Date())
      .first();

    if (!tokenRecord) {
      return reply.code(401).send({ error: 'Invalid or expired token' });
    }

    const asset = await getAssetFromDB(tokenRecord.asset_id);
    return await serveS3Content(asset, reply, 'MISS', true);
  });
};