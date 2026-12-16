import memos from '../memos.js';

export default function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') return response.status(405).json({ error: 'READ_ONLY' });
  const match = /^\/api\/notes\/([^/?#]+)$/u.exec(request.url);
  if (!match) return response.status(404).json({ error: 'UNKNOWN_RESOURCE' });
  return memos({ method: 'GET', headers: request.headers, signedPath: request.url, url: '/api/memos/' + match[1] }, response);
}
