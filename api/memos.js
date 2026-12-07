import config from '../aleph.config.json' with { type: 'json' };

// Stage 2: only fictional training notes; no login enforcement yet.
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }
  try {
    const url = new URL(process.env.SUPABASE_URL || '');
    const key = process.env.SUPABASE_SECRET_KEY;
    if (url.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/u.test(url.hostname)
        || url.port || url.username || url.password || url.pathname !== '/' || url.search || url.hash
        || !key || !key.startsWith('sb_secret_')) throw new Error('Invalid server configuration');
    const endpoint = new URL('/rest/v1/memos', url);
    endpoint.searchParams.set('select', 'title,content');
    endpoint.searchParams.set('order', 'id.asc');
    const result = await fetch(endpoint, {
      headers: { apikey: key, Accept: 'application/json' },
      redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) throw new Error('Database read failed');
    const rows = await result.json();
    if (!Array.isArray(rows) || rows.some(row => typeof row?.title !== 'string' || typeof row?.content !== 'string')) {
      throw new Error('Unexpected database response');
    }
    return response.status(200).json({
      sampleMarker: config.sampleMarker,
      notes: rows.map(({ title, content }) => ({ title, content })),
    });
  } catch {
    return response.status(503).json({ error: 'MEMOS_UNAVAILABLE' });
  }
}
