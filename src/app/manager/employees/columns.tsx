"use client"

import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import DataTable, { DataTableMeta } from "@/components/dataTable";
import { DeleteIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { z } from "zod/v4";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

async function deleteEmployee(employeeUid: number) {
	return fetch("/api/menuitems/delete", {
		method: "POST",
		body: JSON.stringify({
			tableName: "employees",
			conditionCol: "uid",
			conditionVal: employeeUid.toString(),
		}),
		headers: { "Content-Type": "application/json" },
	});
}

async function pushEmployeeToDB(data: { uid: number; employee_name: string; status: string }) {
	const response = await fetch("/api/data?table=employees", {
		method: "POST",
		body: JSON.stringify(data),
		headers: { "Content-Type": "application/json" },
	});
	if (!response.ok) throw new Error("Failed to add employee.");
	return response.json();
}

export type Employee = {
	uid: number;
	employee_name: string;
	status: string;
};

export const columns: ColumnDef<Employee>[] = [
	{ accessorKey: "uid", header: "ID" },
	{ accessorKey: "employee_name", header: "Name" },
	{ accessorKey: "status", header: "Status" },
	{
		id: "delete",
		header: "",
		cell: ({ row, table }) => {
			const employee = row.original;
			const [waitingForDB, setWaitingForDB] = useState(false);

			return (
				<Button
					disabled={waitingForDB}
					aria-label={`Delete employee ${employee.employee_name}`}
					onClick={() => {
						setWaitingForDB(true);
						deleteEmployee(employee.uid).then(() => {
							(table.options.meta as DataTableMeta).deleteRowFromState(row.index);
							setWaitingForDB(false);
						});
					}}
					size="icon"
					variant="destructive"
				>
					<DeleteIcon aria-hidden="true" />
				</Button>
			);
		},
	},
];

const employeeFormSchema = z.object({
	uid: z.coerce.number().int().positive(),
	employee_name: z
		.string()
		.min(2, "Name must be at least 2 characters")
		.max(64, "Name must be at most 64 characters"),
	status: z
		.string()
		.min(1, "Status is required")
		.max(32, "Status must be at most 32 characters"),
});

export default function EmployeesTable({ data }: { data: Employee[] }) {
	const [rows, setRows] = useState<Employee[]>(data);
	const [submitting, setSubmitting] = useState(false);
	const [errorMsg, setErrorMsg] = useState<string | null>(null);

	const form = useForm({
		resolver: zodResolver(employeeFormSchema),
		defaultValues: { uid: 0, employee_name: "", status: "Active" },
	});

	async function onAddSubmit(values: z.infer<typeof employeeFormSchema>) {
		setSubmitting(true);
		setErrorMsg(null);
		try {
			await pushEmployeeToDB(values);
			setRows((prev) => [...prev, values]);
			form.reset({ uid: 0, employee_name: "", status: "Active" });
		} catch (e: any) {
			setErrorMsg(e?.message ?? "Failed to add employee.");
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<div className="flex flex-col gap-3">
			<div>
				<Popover>
					<PopoverTrigger asChild>
						<Button aria-label="Open add employee form">Add Employee</Button>
					</PopoverTrigger>
					<PopoverContent>
						<form
							id="add-employee-form"
							onSubmit={form.handleSubmit(onAddSubmit)}
							className="flex flex-col gap-4"
							aria-label="Add a new employee"
						>
							<FieldGroup>
								<Controller
									name="uid"
									control={form.control}
									render={({ field, fieldState }) => (
										<Field data-invalid={fieldState.invalid}>
											<FieldLabel htmlFor="add-employee-uid">Employee ID</FieldLabel>
											<Input
												{...field}
												value={field.value as unknown as string}
												id="add-employee-uid"
												aria-invalid={fieldState.invalid}
												placeholder="Numeric ID"
												autoComplete="off"
											/>
											{fieldState.invalid && (
												<FieldError errors={[fieldState.error]} />
											)}
										</Field>
									)}
								/>
								<Controller
									name="employee_name"
									control={form.control}
									render={({ field, fieldState }) => (
										<Field data-invalid={fieldState.invalid}>
											<FieldLabel htmlFor="add-employee-name">Name</FieldLabel>
											<Input
												{...field}
												id="add-employee-name"
												aria-invalid={fieldState.invalid}
												placeholder="Employee name"
												autoComplete="off"
											/>
											{fieldState.invalid && (
												<FieldError errors={[fieldState.error]} />
											)}
										</Field>
									)}
								/>
								<Controller
									name="status"
									control={form.control}
									render={({ field, fieldState }) => (
										<Field data-invalid={fieldState.invalid}>
											<FieldLabel htmlFor="add-employee-status">Status</FieldLabel>
											<Input
												{...field}
												id="add-employee-status"
												aria-invalid={fieldState.invalid}
												placeholder="Active / Inactive"
												autoComplete="off"
											/>
											{fieldState.invalid && (
												<FieldError errors={[fieldState.error]} />
											)}
										</Field>
									)}
								/>
							</FieldGroup>
							<Separator />
							<FieldGroup>
								<Field>
									<Button type="submit" disabled={submitting}>
										{submitting ? "Adding…" : "Add Employee"}
									</Button>
								</Field>
								{errorMsg && (
									<p role="alert" className="text-sm text-destructive">
										{errorMsg}
									</p>
								)}
							</FieldGroup>
						</form>
					</PopoverContent>
				</Popover>
			</div>
			<DataTable columns={columns} data={rows} />
		</div>
	);
}
