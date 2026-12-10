export default {
  fetch(request, env) {
    if (request.method === 'GET' && new URL(request.url).pathname === '/api/geo') {
      return Response.json(
        {
          country: request.headers.get('CF-IPCountry'),
          state: request.headers.get('CF-Region-Code'),
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return env.ASSETS.fetch(request);
  },
};
