import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const prerender = false;

export const GET: RequestHandler = () => {
	// Keep public health minimal; detailed upstream rollups live behind /api/admin/health.
	return json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
};
