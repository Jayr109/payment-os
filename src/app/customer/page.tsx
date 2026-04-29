import CustomerKiosk from "@/app/customer/CustomerKiosk";
import { viewActiveMItem } from "../api/menu/route";

export interface DrinkDetails {
	drinkId: number;
	displayName: string;
	cost: number;
	category: string;
	featured?: boolean;
}

export default async function CustomerPage() {
	let drinks: DrinkDetails[] = [];

	try {
		const result = await viewActiveMItem();
		if (!result?.length) {
			throw new Error("No active menu items found!");
		}

		drinks = result.map((row) => ({
			drinkId: Number(row.id),
			displayName: row.itemname as string,
			cost: Number(row.cost),
			category: (row.category as string) || "Tea",
			featured: row.featured === true,
		}));
	} catch (err : any) {
		console.error("Failed to fetch menu items for customer view:", err);
	}

	return <CustomerKiosk drinks={drinks} />;
}
