// Cloudflare Worker entry point serving static game assets via Workers Assets binding
export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    const url = new URL(request.url);
    if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
      headers.set('Cache-Control', 'public, max-age=3600, must-revalidate');
    } else if (url.pathname === '/' || url.pathname.endsWith('.html')) {
      headers.set('Cache-Control', 'public, max-age=60, must-revalidate');
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
