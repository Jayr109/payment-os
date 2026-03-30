import CashierDashboard, {DrinkDetails} from "@/app/cashier/dashboard";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), '.env') });

export default async function CashierPage() {
	// Wraps the client dashboard in a server component to allow us to provide it queried data

	const drinksResponse = await fetch("csce331-project3.blakeleynicholson.com" + "/api/data?table=menu_items");
	const drinksResponseJson = await drinksResponse.json();

	let drinksList:DrinkDetails[] = [];
	for (let index in drinksResponseJson) {
		let drink = drinksResponseJson[index];
		if (drink.active) {
			drinksList.push({
				drinkId: drink.id,
				displayName: drink.itemname,
				cost: drink.cost,
			});
		}
	}

	return (
		<CashierDashboard drinks={drinksList}/>
	)
}