import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
	host: process.env.DB_HOST,
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_NAME,
	port: Number(process.env.DB_PORT || 5432),
	ssl: {
		rejectUnauthorized: false,
	},
});



type dbTable = "incoming_shipments" | "inventory" | "menu_items" | "menu_items_inventory_connector" |
	"order_menu_item_connector" | "orders" | "team_members" | "transactions" | "zreport";

export async function updateTable(tableName: dbTable, colToUpdate: string, newValue: string, conditionCol: string, conditionVal: string) {
	const request = `UPDATE ${tableName} SET ${colToUpdate} = ${newValue} WHERE ${conditionCol} = ${conditionVal}`;

	// console.log(request);

	const result = await pool.query(request);
	// console.log(result);
	return result;
}

// export async function updateTable(tableName: dbTable, colToUpdate: string, newValue: string, conditionCol: string, conditionVal: string) {
// 	return "a";
// }