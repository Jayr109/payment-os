import {deleteFromTable} from "@/utils/db/delete";
import {insertIItem} from "@/app/api/menu/route";
import * as z from "zod";

const MenuItem = z.object({
	id: z.number(),
	itemname: z.string(),
	cost: z.number(),
})

export async function POST(request: { url: string | URL; json: () => any; }) {
	const { searchParams } = new URL(request.url);

	try {
		const body = await request.json();

		if (!body || typeof body !== 'object' || Array.isArray(body)) {
			return Response.json({ error: 'Request body must be a JSON object' }, { status: 400 });
		}

		const menuItem = MenuItem.parse(body);

		const result = await insertIItem(menuItem.id, menuItem.itemname, menuItem.cost);

		console.log(result);

		return result;
	} catch (error: any) {
		if (error instanceof z.ZodError) {
			console.error("API route menuitems/add was passed an invalid menu item object.");
			return Response.json(
				{
					error: z.prettifyError(error),
					code: null,
					detail: null,
				},
				{status: 500}
			);
		}

		console.error('DB INSERT ERROR:', error);
		return Response.json(
			{
				error: error.message,
				code: error.code || null,
				detail: error.detail || null,
			},
			{ status: 500 }
		);
	}
}
