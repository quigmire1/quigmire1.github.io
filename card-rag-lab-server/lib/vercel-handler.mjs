import { timingSafeEqual } from 'node:crypto';
import { schemaApi, dataApi, compareApi } from '../worker/api.js';

// A best-effort limit for anonymous read-only requests. Serverless instances do not
// share memory; paid AI must remain off until provider-level controls are enabled.
const searchBuckets = new Map();
function anonymousRequestLimited(request, route) {
  const ip = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || 'unknown';
  const key = route + ':' + ip.split(',')[0].trim().slice(0, 80);
  const minute = Math.floor(Date.now() / 60000);
  if (searchBuckets.size > 1000) searchBuckets.clear();
  const entry = searchBuckets.get(key);
  const count = entry?.minute === minute ? entry.count + 1 : 1;
  searchBuckets.set(key, { minute, count });
  return count > (route === 'data' ? 30 : 10);
}

function authorized(header, user, password) {
  if (!header?.startsWith('Basic ')) return false;
  const expected = Buffer.from(`${user}:${password}`);
  const received = Buffer.from(header.slice(6), 'base64');
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function handle(request, route) {
  const user = process.env.APP_USERNAME, password = process.env.APP_PASSWORD;
  if (new URL(request.url).pathname !== `/api/${route}`) return new Response('Not found', { status: 404 });
  if (route === 'connection' && (!user || !password)) return Response.json({ error: 'Server authentication is not configured' }, { status: 503 });
  if (route === 'connection' && !authorized(request.headers.get('authorization'), user, password)) {
    return new Response('Authentication required', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Card RAG Lab"', 'Cache-Control': 'no-store' } });
  }
  try {
    if (route !== 'connection' && anonymousRequestLimited(request, route)) return Response.json({ error: '조회 요청이 많습니다. 1분 뒤 다시 시도해 주세요.' }, { status: 429, headers: { 'Cache-Control': 'no-store' } });
    if (route === 'connection' || route === 'schema') return await schemaApi(request, process.env);
    if (route === 'data') return await dataApi(request, process.env);
    if (route === 'compare') {
      if (Number(request.headers.get('content-length')) > 4096) return new Response('Request too large', { status: 413 });
      return await compareApi(request, process.env);
    }
    return new Response('Not found', { status: 404 });
  } catch {
    return Response.json({ error: 'API request failed' }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
