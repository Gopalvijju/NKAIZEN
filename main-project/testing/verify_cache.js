const http = require('http');

const TARGET = 'http://localhost:3000/api/v1/dashboard';
const TOKEN_URL = 'http://localhost:3000/api/v1/auth/login';

async function request(url, token) {
  return new Promise((resolve) => {
    const start = Date.now();
    const req = http.get(url, {
      headers: { Authorization: `Bearer ${token}` }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ latency: Date.now() - start, status: res.statusCode }));
    });
    req.on('error', (e) => resolve({ error: e.message }));
  });
}

async function run() {
  console.log('🏁 Benchmarking Caching Performance...');
  
  // 1. Get Token
  const loginRes = await new Promise(r => {
    const req = http.request(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' } }, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => r(JSON.parse(d)));
    });
    req.write(JSON.stringify({ email: 'admin@nkaizen.com', password: 'Admin@123', orgId: 'ORG-001' }));
    req.end();
  });
  const token = loginRes.accessToken;

  // 2. First Request (Cold Cache)
  console.log('📡 Request 1: Cold Cache (Fetching from DB/Mock)...');
  const r1 = await request(TARGET, token);
  console.log(`   Latency: ${r1.latency}ms`);

  // 3. Second Request (Warm Cache)
  console.log('⚡ Request 2: Warm Cache (Fetching from Memory)...');
  const r2 = await request(TARGET, token);
  console.log(`   Latency: ${r2.latency}ms`);

  const improvement = ((r1.latency - r2.latency) / r1.latency * 100).toFixed(1);
  console.log(`\n✅ Cache verification: ${improvement}% faster!`);
  
  if (r2.latency < 20) {
    console.log('✨ Enterprise Performance Target Met (<20ms for cached routes).');
  } else {
    console.log('⚠ Cache latency higher than expected.');
  }
}

run();
