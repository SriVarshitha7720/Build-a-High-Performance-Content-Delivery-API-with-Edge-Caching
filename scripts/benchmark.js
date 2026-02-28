const axios = require('axios');

async function runBenchmark() {
  const url = 'http://localhost:3000/assets/test-id/download';
  let hits = 0;
  const total = 100;

  // First request to prime the cache
  const first = await axios.get(url);
  const etag = first.headers.etag;

  for (let i = 0; i < total; i++) {
    const res = await axios.get(url, {
      headers: { 'If-None-Match': etag },
      validateStatus: (status) => status === 304 || status === 200
    });
    if (res.status === 304) hits++;
  }

  console.log(`Cache Hit Ratio: ${(hits / total) * 100}%`);
}

runBenchmark();