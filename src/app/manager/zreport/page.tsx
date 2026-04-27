import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import ManagerHeader from "@/app/manager/shared/managerHeader";
import {
	Breadcrumb, BreadcrumbItem, BreadcrumbLink,
	BreadcrumbList, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
	Table, TableBody, TableCell, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import pool from "@/lib/db";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

interface ZReportRow {
	date: string;
	generated_at: string;
	generated_by: string;
}

interface DayTotals {
	num_transactions: string;
	total_sales: string;
	total_tips: string;
}

async function runZReport(formData: FormData) {
	"use server";

	const today = new Date().toISOString().split("T")[0];
	const generatedBy = formData.get("generated_by") as string;

	const existing = await pool.query<ZReportRow>(
		"SELECT date FROM zreport WHERE date = $1",
		[today]
	);
	if (existing.rows.length > 0) return;

	await pool.query(
		"INSERT INTO zreport (date, generated_at, generated_by) VALUES ($1, NOW(), $2)",
		[today, generatedBy]
	);

	revalidatePath("/manager/zreport");
	revalidatePath("/manager/xreport");
}

export default async function ZReportPage() {
	const session = await getServerSession(authOptions);
	if (!session) redirect("/login?callbackUrl=/manager/zreport");

	const today = new Date().toISOString().split("T")[0];
	const managerName = session.user?.name ?? "Unknown";

	let alreadyRun = false;
	let generatedAt: string | null = null;
	let generatedBy: string | null = null;
	let t: DayTotals = { num_transactions: "0", total_sales: "0", total_tips: "0" };
	let dbError = false;

	try {
		const existingResult = await pool.query<ZReportRow>(
			"SELECT date, generated_at, generated_by FROM zreport WHERE date = $1",
			[today]
		);
		alreadyRun = existingResult.rows.length > 0;
		generatedAt = alreadyRun
			? new Date(existingResult.rows[0].generated_at).toLocaleTimeString("en-US", {
				hour: "numeric", minute: "2-digit", hour12: true,
			})
			: null;
		generatedBy = alreadyRun ? existingResult.rows[0].generated_by : null;

		const totalsResult = await pool.query<DayTotals>(`
			SELECT
				COUNT(*)               AS num_transactions,
				COALESCE(SUM(cost), 0) AS total_sales,
				COALESCE(SUM(tip), 0)  AS total_tips
			FROM transactions
			WHERE date::date = CURRENT_DATE
		`);
		t = totalsResult.rows[0];
	} catch (err) {
		console.error("ZReport DB error:", err);
		dbError = true;
	}

	if (dbError) {
		return (
			<main className="flex flex-col w-full">
				<ManagerHeader breadcrumbs={
					<Breadcrumb>
						<BreadcrumbList>
							<BreadcrumbItem><BreadcrumbLink href="/manager">Manager</BreadcrumbLink></BreadcrumbItem>
							<BreadcrumbSeparator />
							<BreadcrumbItem>Reports</BreadcrumbItem>
							<BreadcrumbSeparator />
							<BreadcrumbItem><BreadcrumbLink href="/manager/zreport">Z-Report</BreadcrumbLink></BreadcrumbItem>
						</BreadcrumbList>
					</Breadcrumb>
				} />
				<div className="p-6">
					<p className="text-destructive">Unable to connect to the database. Please check your network connection.</p>
				</div>
			</main>
		);
	}

	const grandTotal = parseFloat(t.total_sales) + parseFloat(t.total_tips);

	const today_label = new Date().toLocaleDateString("en-US", {
		weekday: "long", year: "numeric", month: "long", day: "numeric",
	});

	return (
		<main className="flex flex-col w-full">
			<ManagerHeader breadcrumbs={
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink href="/manager">Manager</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>Reports</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbLink href="/manager/zreport">Z-Report</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			} />

			<div className="p-6 flex flex-col gap-6 max-w-lg">
				<div className="flex items-start justify-between">
					<div>
						<h1 className="text-2xl font-semibold">Z-Report</h1>
						<p className="text-sm text-muted-foreground mt-1">
							End-of-day totals for {today_label}
						</p>
						{alreadyRun && (
							<p className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
								Z-Report generated at {generatedAt} by {generatedBy}. Cannot be run again until tomorrow.
							</p>
						)}
					</div>
					{!alreadyRun && (
						<form action={runZReport}>
							<input type="hidden" name="generated_by" value={managerName} />
							<Button type="submit" variant="destructive">
								Generate Z-Report
							</Button>
						</form>
					)}
				</div>

				<div className="rounded-lg border overflow-auto">
					<Table>
						<TableBody>
							<TableRow>
								<TableCell className="font-medium">Total Transactions</TableCell>
								<TableCell className="text-right">{t.num_transactions}</TableCell>
							</TableRow>
							<TableRow>
								<TableCell className="font-medium">Total Sales</TableCell>
								<TableCell className="text-right">${parseFloat(t.total_sales).toFixed(2)}</TableCell>
							</TableRow>
							<TableRow>
								<TableCell className="font-medium">Total Tips</TableCell>
								<TableCell className="text-right">${parseFloat(t.total_tips).toFixed(2)}</TableCell>
							</TableRow>
							<TableRow className="font-semibold border-t-2">
								<TableCell>Grand Total</TableCell>
								<TableCell className="text-right">${grandTotal.toFixed(2)}</TableCell>
							</TableRow>
						</TableBody>
					</Table>
				</div>

				{/* Employee Signature */}
				<div className="rounded-lg border p-4 flex flex-col gap-1 text-sm">
					<p className="font-medium">Manager Signature</p>
					{alreadyRun ? (
						<>
							<p className="text-muted-foreground">Signed by: <span className="font-medium text-foreground">{generatedBy}</span></p>
							<p className="text-muted-foreground">Time: {generatedAt}</p>
						</>
					) : (
						<p className="text-muted-foreground">Unsigned — generate the Z-Report to sign off on today's totals.</p>
					)}
				</div>
			</div>
		</main>
	);
}
