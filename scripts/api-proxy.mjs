/**
 * Local proxy for testing the web build against the real API.
 *
 * The API picks the store from the Origin header and doesn't allow
 * browser calls from localhost (no CORS). This proxy forwards every request
 * to the real API with Origin set to the store's website, and adds CORS
 * headers so the browser accepts the answer.
 *
 *   node scripts/api-proxy.mjs [port] [origin] [target]
 *   defaults: 8787  https://thebartanwala.com  https://api.pksoftabh.com
 *
 * Then start the web app with EXPO_PUBLIC_API_URL=http://localhost:8787
 * (the "expo-web-proxy" entry in .claude/launch.json does both).
 * Development only: never point a build at it.
 */
import http from 'node:http';
import https from 'node:https';

const PORT = Number(process.argv[2]) || 8787;
const ORIGIN = process.argv[3] || 'https://thebartanwala.com';
const TARGET = new URL(process.argv[4] || 'https://api.pksoftabh.com');

http
  .createServer((req, res) => {
    const cors = {
      'access-control-allow-origin': req.headers.origin || '*',
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': req.headers['access-control-request-headers'] || '*',
      'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'access-control-expose-headers': '*',
    };
    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      res.end();
      return;
    }

    const headers = { ...req.headers, host: TARGET.host, origin: ORIGIN, referer: `${ORIGIN}/` };
    const started = Date.now();
    const upstream = https.request(
      { protocol: TARGET.protocol, host: TARGET.hostname, port: TARGET.port || 443, path: req.url, method: req.method, headers },
      (answer) => {
        const out = { ...answer.headers };
        // the API's own CORS headers (if any) would clash with ours
        for (const key of Object.keys(out)) if (key.startsWith('access-control-')) delete out[key];
        res.writeHead(answer.statusCode ?? 502, { ...out, ...cors });
        answer.pipe(res);
        console.log(`${req.method} ${req.url} -> ${answer.statusCode} (${Date.now() - started} ms)`);
      },
    );
    upstream.on('error', (err) => {
      console.log(`${req.method} ${req.url} -> failed: ${err.message}`);
      res.writeHead(502, cors);
      res.end(String(err));
    });
    req.pipe(upstream);
  })
  .listen(PORT, () => console.log(`API proxy on http://localhost:${PORT} -> ${TARGET.origin} as ${ORIGIN}`));
