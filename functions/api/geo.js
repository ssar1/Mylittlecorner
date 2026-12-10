export function onRequestGet({ request }) {
  return Response.json(
    {
      country: request.headers.get('CF-IPCountry'),
      state: request.headers.get('CF-Region-Code'),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
