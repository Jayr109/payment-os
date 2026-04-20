import CashierDashboard, { DrinkDetails } from "@/app/cashier/dashboard";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { queryTable, getEmployeeIdByName } from "@/app/api/db";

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

	// Resolve the logged-in employee's DB uid so it is recorded on transactions.
	// Falls back to 0 if no matching employee row is found.
	const employeeId = session.user?.name
		? await getEmployeeIdByName(session.user.name).catch(() => 0)
		: 0;

	return (
		<CashierDashboard drinks={drinksList} employeeId={employeeId}/>
	)
}
