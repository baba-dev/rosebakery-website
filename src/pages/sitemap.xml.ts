import type { APIRoute } from 'astro';
// All current routes contain unapproved content. Do not advertise them to crawlers.
// Populate only approved canonical routes and their approved language equivalents at launch.
export const GET: APIRoute = () => new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n', {headers:{'Content-Type':'application/xml; charset=utf-8'}});
