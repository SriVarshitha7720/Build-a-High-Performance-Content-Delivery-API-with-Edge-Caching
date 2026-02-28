const crypto = require('crypto');
const { Upload } = require('@aws-sdk/lib-storage');
const { S3Client } = require('@aws-sdk/client-s3');
const { createAssetRecord, publishNewVersion, createAccessToken } = require('../models/db');
const { Transform } = require('stream');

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
  // Existing Upload Logic...
  fastify.post('/assets/upload', async (request, reply) => {
    // ... (Your existing code here)
  });

  // NEW: POST /assets/:id/publish
  fastify.post('/assets/:id/publish', async (request, reply) => {
    const { id } = request.params;
    const data = await request.file();
    const objectKey = `${Date.now()}-v-new-${data.filename}`;
    
    const hash = crypto.createHash('sha256');
    let sizeBytes = 0;

    const monitor = new Transform({
      transform(chunk, encoding, callback) {
        sizeBytes += chunk.length;
        hash.update(chunk);
        callback(null, chunk);
      }
    });

    try {
      const upload = new Upload({
        client: s3,
        params: {
          Bucket: process.env.S3_BUCKET || 'assets',
          Key: objectKey,
          Body: data.file.pipe(monitor),
        },
      });

      await upload.done();
      const etag = `"${hash.digest('hex')}"`;

      const versionData = {
        object_storage_key: objectKey,
        size_bytes: sizeBytes,
        etag: etag
      };

      await publishNewVersion(id, versionData);

      // CACHE INVALIDATION: Purge Redis so next GET is a MISS
      await fastify.redis.del(`asset_meta:${id}`);

      return reply.code(200).send({ message: "Version published and cache invalidated" });
    } catch (err) {
      return reply.code(500).send({ error: err.message });
    }
  });

  // NEW: Create Token for private assets
  fastify.post('/assets/:id/token', async (request, reply) => {
    const { id } = request.params;
    const tokenData = await createAccessToken(id);
    return reply.code(201).send(tokenData);
  });
};