const axios = require('axios');

describe('CDN Caching Logic', () => {
  const BASE_URL = 'http://localhost:3000';
  let testAssetId;
  let testEtag;

  it('should return 200 and an ETag on first download', async () => {
    // Note: Assumes an asset with ID 'test-uuid' exists from a seed or setup
    const res = await axios.get(`${BASE_URL}/assets/test-uuid/download`, {
      headers: { 'X-Origin-Secret': 'super-secret-origin-key-2026' }
    });
    
    expect(res.status).toBe(200);
    expect(res.headers).toHaveProperty('etag');
    testEtag = res.headers.etag;
  });

  it('should return 304 Not Modified when ETag matches', async () => {
    try {
      await axios.get(`${BASE_URL}/assets/test-uuid/download`, {
        headers: { 
          'X-Origin-Secret': 'super-secret-origin-key-2026',
          'If-None-Match': testEtag 
        }
      });
    } catch (error) {
      expect(error.response.status).toBe(304);
    }
  });
});