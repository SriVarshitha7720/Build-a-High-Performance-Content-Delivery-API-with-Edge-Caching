require('dotenv').config();
const crypto = require('crypto'); // Added for token generation

const knex = require('knex')({
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'db',
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: 5432
  },
  pool: { min: 2, max: 10 }
});

async function getAssetFromDB(id) {
  return knex('assets').where({ id }).first();
}

// Logic to create a secure, short-lived token
async function createAccessToken(assetId, ttlMinutes = 15) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + ttlMinutes * 60000);

  await knex('access_tokens').insert({
    token,
    asset_id: assetId,
    expires_at: expiresAt
  });

  return { token, expires_at: expiresAt };
}

async function createAssetRecord(assetData, versionData) {
  return knex.transaction(async (trx) => {
    const [asset] = await trx('assets').insert(assetData).returning('*');
    await trx('asset_versions').insert({
      ...versionData,
      asset_id: asset.id
    });
    return asset;
  });
}

// Logic for POST /assets/:id/publish to add new versions
async function publishNewVersion(assetId, versionData) {
  return knex.transaction(async (trx) => {
    const [version] = await trx('asset_versions')
      .insert({ ...versionData, asset_id: assetId })
      .returning('*');
    
    await trx('assets')
      .where({ id: assetId })
      .update({ 
        object_storage_key: versionData.object_storage_key,
        etag: versionData.etag,
        size_bytes: versionData.size_bytes
      });
      
    return version;
  });
}

module.exports = { knex, getAssetFromDB, createAssetRecord, createAccessToken, publishNewVersion };