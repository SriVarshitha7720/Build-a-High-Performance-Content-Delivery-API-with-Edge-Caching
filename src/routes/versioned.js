const { knex } = require('../models/db');
const { getCacheHeaders } = require('../services/cache');

module.exports = async function (fastify) {
  fastify.get('/assets/public/:version_id', async (request, reply) => {
    const { version_id } = request.params;

    const version = await knex('asset_versions')
      .where({ id: version_id })
      .first();

    if (!version) {
      return reply.code(404).send({ error: 'Asset version not found' });
    }

    // Set Immutable Caching Headers
    reply.header('Cache-Control', getCacheHeaders(false, true));
    reply.header('ETag', version.etag);

    // Serve the specific file version from storage
    // In production, you would stream from S3 here using the object_storage_key
    return reply.send({ 
      message: "Direct download of versioned asset",
      key: version.object_storage_key 
    });
  });
};