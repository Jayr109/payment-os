import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import ManagerHeader from "@/app/manager/shared/managerHeader";
import {
	Breadcrumb, BreadcrumbItem, BreadcrumbLink,
	BreadcrumbList, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
	Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { getZReportForDate, getHourlyTotals, HourlyRow } from "@/app/api/db";

export const runtime = "nodejs";

export default async function XReportPage() {
	const session = await getServerSession(authOptions);
	if (!session) redirect("/login?callbackUrl=/manager/xreport");

	const today = new Date().toISOString().split("T")[0];

	let dayClosed = false;
	let closedAt: string | null = null;
	let closedBy: string | null = null;
	let rows: HourlyRow[] = [];
	let dbError = false;

	try {
		const zReport = await getZReportForDate(today);
		dayClosed = zReport !== null;
		closedAt = dayClosed
			? new Date(zReport!.generated_at).toLocaleTimeString("en-US", {
				hour: "numeric", minute: "2-digit", hour12: true,
			})
			: null;
		closedBy = dayClosed ? zReport!.generated_by : null;

		rows = await getHourlyTotals();
	} catch (err) {
		console.error("XReport DB error:", err);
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
							<BreadcrumbItem><BreadcrumbLink href="/manager/xreport">X-Report</BreadcrumbLink></BreadcrumbItem>
						</BreadcrumbList>
					</Breadcrumb>
				} />
				<div className="p-6">
					<p className="text-destructive">Unable to connect to the database. Please check your network connection.</p>
				</div>
			</main>
		);
	}

	const grandSales = rows.reduce((sum, r) => sum + parseFloat(r.total_sales), 0);
	const grandTips  = rows.reduce((sum, r) => sum + parseFloat(r.total_tips), 0);
	const grandCount = rows.reduce((sum, r) => sum + parseInt(r.num_transactions), 0);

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
							<BreadcrumbLink href="/manager/xreport">X-Report</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			} />

			<div className="p-6 flex flex-col gap-6">
				<div>
					<h1 className="text-2xl font-semibold">X-Report</h1>
					<p className="text-sm text-muted-foreground mt-1">
						Hourly sales activity for {today_label}
					</p>
					{dayClosed && (
						<p className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
							Day is closed — Z-Report was generated at {closedAt} by {closedBy}. X-Report values have been reset to zero.
						</p>
					)}
				</div>

				{dayClosed ? (
					<div className="rounded-lg border overflow-auto">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Hour</TableHead>
									<TableHead className="text-right">Transactions</TableHead>
									<TableHead className="text-right">Sales</TableHead>
									<TableHead className="text-right">Tips</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								<TableRow className="font-semibold">
									<TableCell>Total</TableCell>
									<TableCell className="text-right">0</TableCell>
									<TableCell className="text-right">$0.00</TableCell>
									<TableCell className="text-right">$0.00</TableCell>
								</TableRow>
							</TableBody>
						</Table>
					</div>
				) : rows.length === 0 ? (
					<p className="text-muted-foreground">No transactions recorded yet today.</p>
				) : (
					<div className="rounded-lg border overflow-auto">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Hour</TableHead>
									<TableHead className="text-right">Transactions</TableHead>
									<TableHead className="text-right">Sales</TableHead>
									<TableHead className="text-right">Tips</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{rows.map((row, i) => (
									<TableRow key={i}>
										<TableCell>
											{new Date(row.hour).toLocaleTimeString("en-US", { hour: "numeric", hour12: true })}
										</TableCell>
										<TableCell className="text-right">{row.num_transactions}</TableCell>
										<TableCell className="text-right">${parseFloat(row.total_sales).toFixed(2)}</TableCell>
										<TableCell className="text-right">${parseFloat(row.total_tips).toFixed(2)}</TableCell>
									</TableRow>
								))}
								<TableRow className="font-semibold border-t-2">
									<TableCell>Total</TableCell>
									<TableCell className="text-right">{grandCount}</TableCell>
									<TableCell className="text-right">${grandSales.toFixed(2)}</TableCell>
									<TableCell className="text-right">${grandTips.toFixed(2)}</TableCell>
								</TableRow>
							</TableBody>
						</Table>
					</div>
				)}
			</div>
		</main>
	);
}
