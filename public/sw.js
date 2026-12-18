// No caches. Only supply a static navigation fallback.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || new URL(request.url).pathname !== '/') return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>바이트백 자료실</title><body style="font:18px system-ui;padding:8vw;background:#112b32;color:white"><h1>오프라인 상태입니다</h1><p>인터넷에 연결한 뒤 기기 승인을 확인해 주세요.</p><a style="color:#72e2be" href="/">다시 연결</a></body></html>',
    { headers: { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control':'no-store' } }
  )));
});
