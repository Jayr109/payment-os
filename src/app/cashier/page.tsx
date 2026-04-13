import CashierDashboard, { DrinkDetails } from "@/app/cashier/dashboard";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { queryTable } from "@/app/api/db";

export default async function CashierPage() {
	const session = await getServerSession(authOptions);
	if (!session) {
		redirect("/login?callbackUrl=/cashier");
	}

	const items = await queryTable('menu_items');
	const drinksList: DrinkDetails[] = Array.isArray(items)
		? items
			.filter((drink) => drink.active)
			.map((drink) => ({
				drinkId: drink.id,
				displayName: drink.itemname,
				cost: drink.cost,
			}))
		: [];

	return (
		<CashierDashboard drinks={drinksList}/>
	)
}
