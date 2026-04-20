import { getActiveMenuItems } from '@/app/api/db';

export const runtime = 'nodejs';

export async function GET() {
	try {
		const items = await getActiveMenuItems();
		return Response.json(items);
	} catch (error: any) {
		return Response.json({ error: error.message }, { status: 500 });
	}
}
