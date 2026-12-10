import type { APIRoute } from 'astro';
import { brandIcon } from '../lib/brand-images';
export const GET: APIRoute = async () => new Response(new Uint8Array(await brandIcon(180)), {headers:{'Content-Type':'image/png'}});
