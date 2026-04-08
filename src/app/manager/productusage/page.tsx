"use client";

import { useState } from "react";
import ManagerHeader from "@/app/manager/shared/managerHeader";
import {
	Breadcrumb, BreadcrumbItem, BreadcrumbLink,
	BreadcrumbList, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
	Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface UsageRow {
	itemname: string;
	total_used: string;
}

export default function ProductUsagePage() {
	const today = new Date().toISOString().split("T")[0];
	const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

	const [from, setFrom] = useState(weekAgo);
	const [to, setTo] = useState(today);
	const [rows, setRows] = useState<UsageRow[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [searched, setSearched] = useState(false);

	async function fetchUsage() {
		setLoading(true);
		setError(null);
		try {
			const res = await fetch(`/api/reports/productusage?from=${from}&to=${to}`);
			if (!res.ok) throw new Error("Failed to fetch usage data");
			const data = await res.json();
			setRows(data);
			setSearched(true);
		} catch (e: any) {
			setError(e.message);
		} finally {
			setLoading(false);
		}
	}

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
							<BreadcrumbLink href="/manager/productusage">Product Usage</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			} />

			<div className="p-6 flex flex-col gap-6">
				<div>
					<h1 className="text-2xl font-semibold">Product Usage</h1>
					<p className="text-sm text-muted-foreground mt-1">
						Inventory consumed over a given time window.
					</p>
				</div>

				<div className="flex flex-row gap-4 items-end">
					<div className="flex flex-col gap-1">
						<Label htmlFor="from">From</Label>
						<Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
					</div>
					<div className="flex flex-col gap-1">
						<Label htmlFor="to">To</Label>
						<Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
					</div>
					<Button onClick={fetchUsage} disabled={loading}>
						{loading ? "Loading…" : "Generate"}
					</Button>
				</div>

				{error && <p className="text-destructive">{error}</p>}

				{searched && rows.length === 0 && (
					<p className="text-muted-foreground">No inventory usage recorded in that time window.</p>
				)}

				{rows.length > 0 && (
					<>
						<div className="w-full">
							<ResponsiveContainer width="100%" height={288} minWidth={0}>
								<BarChart data={rows} margin={{ top: 4, right: 16, left: 0, bottom: 60 }}>
									<CartesianGrid strokeDasharray="3 3" />
									<XAxis dataKey="itemname" angle={-35} textAnchor="end" interval={0} tick={{ fontSize: 12 }} />
									<YAxis />
									<Tooltip formatter={(value) => [`${value}`, "Units Used"]} />
									<Bar dataKey="total_used" name="Units Used" fill="#dc2626" radius={[4, 4, 0, 0]} />
								</BarChart>
							</ResponsiveContainer>
						</div>

						<div className="rounded-lg border overflow-auto">
							<Table aria-label="Inventory usage results">
								<TableCaption>
									Inventory usage from {from} to {to}
								</TableCaption>
								<TableHeader>
									<TableRow>
										<TableHead scope="col" className="w-full">Ingredient</TableHead>
										<TableHead scope="col" className="text-right whitespace-nowrap">Units Used</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{rows.map((row, i) => (
										<TableRow key={i}>
											<TableCell className="font-medium capitalize">{row.itemname}</TableCell>
											<TableCell className="text-right tabular-nums">{parseFloat(row.total_used).toFixed(2)}</TableCell>
										</TableRow>
									))}
								</TableBody>
								<TableFooter>
									<TableRow>
										<TableCell className="font-semibold">Total</TableCell>
										<TableCell className="text-right font-semibold tabular-nums">
											{rows.reduce((sum, r) => sum + parseFloat(r.total_used), 0).toFixed(2)}
										</TableCell>
									</TableRow>
								</TableFooter>
							</Table>
						</div>
					</>
				)}
			</div>
		</main>
	);
}
