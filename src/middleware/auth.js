const crypto = require('crypto');
const { knex } = require('../models/db');

async function validatePrivateToken(request, reply) {
  const { token } = request.params;
  
  const tokenRecord = await knex('access_tokens')
    .where({ token })
    .where('expires_at', '>', new Date())
    .first();

  if (!tokenRecord) {
    return reply.code(401).send({ error: 'Invalid or expired token' });
  }
  
  request.assetId = tokenRecord.asset_id;
}

module.exports = { validatePrivateToken };