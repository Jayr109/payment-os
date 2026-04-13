import CustomerKiosk from "@/app/customer/CustomerKiosk";
import { viewActiveMItem } from "../api/menu/route";

export interface DrinkDetails {
	drinkId: number;
	displayName: string;
	cost: number;
}

export default async function CustomerPage() {
	let drinks: DrinkDetails[] = [];

	try {
		const result = await viewActiveMItem();
		drinks = result.map((row) => ({
			drinkId: Number(row.id),
			displayName: row.itemname as string,
			cost: Number(row.cost),
		}));
	} catch (err) {
		console.error("Failed to fetch menu items for customer view:", err);
	}

	return <CustomerKiosk drinks={drinks} />;
}
