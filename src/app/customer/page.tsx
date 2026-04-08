import CustomerKiosk from "@/app/customer/CustomerKiosk";
import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
	host: process.env.DB_HOST,
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_NAME,
	port: Number(process.env.DB_PORT || 5432),
	ssl: { rejectUnauthorized: false },
});

export interface DrinkDetails {
	drinkId: number;
	displayName: string;
	cost: number;
}

export default async function CustomerPage() {
	let drinks: DrinkDetails[] = [];

	try {
		const result = await pool.query(
			"SELECT id, itemname, cost FROM menu_items WHERE active = true ORDER BY itemname"
		);
		drinks = result.rows.map((row) => ({
			drinkId: Number(row.id),
			displayName: row.itemname as string,
			cost: Number(row.cost),
		}));
	} catch (err) {
		console.error("Failed to fetch menu items for customer view:", err);
	}

	return <CustomerKiosk drinks={drinks} />;
}
