/**
 * Optional lightweight Cloudflare Worker CORS proxy for production GitHub Pages.
 * Unlocks live ADS-B aircraft (/api/adsb, /api/opensky) and HCMC OpenData (/api/opendata).
 * Deploy with: npx wrangler deploy workers/adsb-proxy.js --name mini-hcmc-proxy
 * Then pass ?adsbProxy=https://<your-worker>.workers.dev or set VITE_ADSB_PROXY at build time.
 */
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== 'GET') {
      return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    let upstream = null;

    if (url.pathname.startsWith('/api/adsb/')) {
      upstream = 'https://api.adsb.lol/v2' + url.pathname.slice('/api/adsb'.length) + url.search;
    } else if (url.pathname.startsWith('/api/opensky/')) {
      upstream = 'https://opensky-network.org/api' + url.pathname.slice('/api/opensky'.length) + url.search;
    } else if (url.pathname.startsWith('/api/opendata/')) {
      upstream = 'https://opendata.hochiminhcity.gov.vn/api' + url.pathname.slice('/api/opendata'.length) + url.search;
    }

    if (!upstream) {
      return new Response(JSON.stringify({ error: 'Unknown proxy route' }), {
        status: 404,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
      });
    }

    const res = await fetch(upstream, { headers: { Accept: 'application/json' } });
    const body = await res.arrayBuffer();
    return new Response(body, {
      status: res.status,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': res.headers.get('Content-Type') || 'application/json',
        'Cache-Control': 'public, max-age=10'
      }
    });
  }
};
