import pg, { PoolClient } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

export const runtime = 'nodejs';

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT || 5432),
  ssl: { rejectUnauthorized: false },
});

export const allowedTables = new Set([
  'employees',
  'incoming_shipments',
  'inventory',
  'inventory_usage',
  'menu_items',
  'menu_items_inventory_connector',
  'order_menu_item_connector',
  'orders',
  'transactions',
  'zreport',
]);

// ── Generic ──────────────────────────────────────────────────────────────────

export async function queryTable(table: string, limit = 50): Promise<any[]> {
  if (!allowedTables.has(table)) throw new Error(`Table "${table}" is not permitted`);
  const result = await pool.query(`SELECT * FROM "${table}" LIMIT $1`, [limit]);
  return result.rows;
}

const IDENT_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
function assertIdent(s: string, kind: string): void {
  if (typeof s !== 'string' || !IDENT_RE.test(s)) {
    throw new Error(`Invalid ${kind} identifier`);
  }
}

export async function insertRow(table: string, data: Record<string, unknown>): Promise<any> {
  if (!allowedTables.has(table)) throw new Error(`Table "${table}" is not permitted`);
  const columns = Object.keys(data);
  for (const c of columns) assertIdent(c, 'column');
  const values = Object.values(data);
  const columnList = columns.map((c) => `"${c}"`).join(', ');
  const paramList = columns.map((_, i) => `$${i + 1}`).join(', ');
  const result = await pool.query(
    `INSERT INTO "${table}" (${columnList}) VALUES (${paramList}) RETURNING *`,
    values
  );
  return result.rows[0];
}

export async function updateRow(
  tableName: string,
  colToUpdate: string,
  newValue: string,
  conditionCol: string,
  conditionVal: string
): Promise<void> {
  if (!allowedTables.has(tableName)) throw new Error(`Table "${tableName}" is not permitted`);
  assertIdent(colToUpdate, 'column');
  assertIdent(conditionCol, 'column');
  await pool.query(
    `UPDATE "${tableName}" SET "${colToUpdate}" = $1 WHERE "${conditionCol}" = $2`,
    [newValue, conditionVal]
  );
}

export async function deleteRow(
  tableName: string,
  conditionCol: string,
  conditionVal: string
): Promise<void> {
  if (!allowedTables.has(tableName)) throw new Error(`Table "${tableName}" is not permitted`);
  assertIdent(conditionCol, 'column');
  await pool.query(`DELETE FROM "${tableName}" WHERE "${conditionCol}" = $1`, [conditionVal]);
}

// ── Menu Items ────────────────────────────────────────────────────────────────

export interface ActiveMenuItem {
  drinkId: number;
  displayName: string;
  cost: number;
}

export async function getActiveMenuItems(): Promise<ActiveMenuItem[]> {
  const result = await pool.query(
    'SELECT id, itemname, cost FROM menu_items WHERE active = true ORDER BY itemname'
  );
  return result.rows.map((row) => ({
    drinkId: Number(row.id),
    displayName: row.itemname as string,
    cost: Number(row.cost),
  }));
}

// ── Inventory Usage ───────────────────────────────────────────────────────────

export async function recordInventoryUsage(menuItemIds: number[]): Promise<number> {
  const connectorResult = await pool.query<{ inventoryid: number }>(
    `SELECT inventoryid FROM menu_items_inventory_connector WHERE menuitemid = ANY($1::int[])`,
    [menuItemIds]
  );
  if (connectorResult.rows.length === 0) return 0;

  // Insert one usage-log row per ingredient consumed
  const values = connectorResult.rows.map((_, i) => `($${i + 1}, 1, NOW())`).join(', ');
  const params = connectorResult.rows.map((r) => r.inventoryid);
  await pool.query(
    `INSERT INTO inventory_usage (inventoryid, quantity, usedat) VALUES ${values}`,
    params
  );

  // Decrement inventory.amount — aggregate counts first so multiple drinks that
  // share an ingredient are handled in a single UPDATE per inventory row.
  const usageCounts: Record<number, number> = {};
  for (const row of connectorResult.rows) {
    usageCounts[row.inventoryid] = (usageCounts[row.inventoryid] ?? 0) + 1;
  }
  const inventoryIds = Object.keys(usageCounts).map(Number);
  const counts = inventoryIds.map((id) => usageCounts[id]);
  await pool.query(
    `UPDATE inventory
        SET amount = GREATEST(amount - counts.cnt, 0)
       FROM (SELECT UNNEST($1::int[]) AS id, UNNEST($2::int[]) AS cnt) AS counts
      WHERE inventory.id = counts.id`,
    [inventoryIds, counts]
  );

  return connectorResult.rows.length;
}

// ── Employee Lookup ───────────────────────────────────────────────────────────

export async function getEmployeeIdByName(name: string): Promise<number> {
  const result = await pool.query<{ uid: number }>(
    'SELECT uid FROM employees WHERE employee_name = $1 LIMIT 1',
    [name]
  );
  return result.rows.length > 0 ? result.rows[0].uid : 0;
}

// ── Product Usage Report ──────────────────────────────────────────────────────

export interface UsageRow {
  itemname: string;
  total_used: string;
}

export async function getProductUsage(from: string, to: string): Promise<UsageRow[]> {
  const result = await pool.query<UsageRow>(`
    SELECT i.itemname, COALESCE(SUM(u.quantity), 0) AS total_used
    FROM inventory_usage u
    JOIN inventory i ON u.inventoryid = i.id
    WHERE u.usedat BETWEEN $1 AND ($2::date + INTERVAL '1 day')
    GROUP BY i.itemname
    ORDER BY total_used DESC
  `, [from, to]);
  return result.rows;
}

// ── Z / X Reports ─────────────────────────────────────────────────────────────

export interface ZReportRow {
  date: string;
  generated_at: string;
  generated_by: string;
}

export interface DayTotals {
  num_transactions: string;
  total_sales: string;
  total_tips: string;
}

export interface HourlyRow {
  hour: Date;
  num_transactions: string;
  total_sales: string;
  total_tips: string;
}

export async function getZReportForDate(date: string): Promise<ZReportRow | null> {
  const result = await pool.query<ZReportRow>(
    'SELECT date, generated_at, generated_by FROM zreport WHERE date = $1',
    [date]
  );
  return result.rows[0] ?? null;
}

export async function insertZReport(date: string, generatedBy: string): Promise<void> {
  await pool.query(
    'INSERT INTO zreport (date, generated_at, generated_by) VALUES ($1, NOW(), $2)',
    [date, generatedBy]
  );
}

export async function getDayTotals(): Promise<DayTotals> {
  const result = await pool.query<DayTotals>(`
    SELECT
      COUNT(*)               AS num_transactions,
      COALESCE(SUM(cost), 0) AS total_sales,
      COALESCE(SUM(tip), 0)  AS total_tips
    FROM transactions
    WHERE date::date = CURRENT_DATE
  `);
  return result.rows[0];
}

export async function getHourlyTotals(): Promise<HourlyRow[]> {
  const result = await pool.query<HourlyRow>(`
    SELECT
      DATE_TRUNC('hour', date) AS hour,
      COUNT(*)                 AS num_transactions,
      COALESCE(SUM(cost), 0)   AS total_sales,
      COALESCE(SUM(tip), 0)    AS total_tips
    FROM transactions
    WHERE date::date = CURRENT_DATE
    GROUP BY hour
    ORDER BY hour
  `);
  return result.rows;
}

// ── Orders / Transactions (for checkout flow) ─────────────────────────────────

export async function insertOrder(name: string, date: Date, client: PoolClient) {
  const o_id = crypto.randomUUID();
  const result = await client.query(
    `INSERT INTO orders (id, name, status, createdat) VALUES ($1, $2, $3, $4) RETURNING *`,
    [o_id, name, 'Pending', date]
  );
  return result.rows[0];
}

export async function insertTransaction(
  o_id: string,
  name: string,
  date: Date,
  cost: number,
  tip: number,
  employeeid: string,
  client: PoolClient
) {
  const t_id = crypto.randomUUID();
  const result = await client.query(
    `INSERT INTO transactions (id, orderid, name, date, cost, tip, employeeid) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [t_id, o_id, name, date, cost, tip, employeeid]
  );
  return result.rows[0];
}
