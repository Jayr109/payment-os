import CustomerKiosk from "@/app/customer/CustomerKiosk";
import { getActiveMenuItems } from "@/app/api/db";

export interface DrinkDetails {
	drinkId: number;
	displayName: string;
	cost: number;
}

export default async function CustomerPage() {
	let drinks: DrinkDetails[] = [];

	try {
		drinks = await getActiveMenuItems();
		if (!drinks?.length) { throw new Error("No menu items found"); }
	} catch (err) {
		console.error("Failed to fetch menu items for customer view:", err);
	}

	return <CustomerKiosk drinks={drinks} />;
}
