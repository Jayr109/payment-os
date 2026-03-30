import CashierDashboard, {DrinkDetails} from "@/app/cashier/dashboard";

export default async function CashierPage() {
	// Wraps the client dashboard in a server component to allow us to provide it queried data

	const drinksResponse = await fetch("http://localhost:3000/api/data?table=menu_items");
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