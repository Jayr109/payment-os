"use client"

import {updateTable} from "@/utils/db/updateTable";

async function deleteInventoryItem(inventoryItemId: number) {
	return fetch("/api/menuitems/delete", {
		method: "POST",
		body: JSON.stringify({
			tableName: "inventory",
			conditionCol: "id",
			conditionVal: inventoryItemId.toString(),
		}),
		headers: {
			"Content-Type": "application/json",
		}
	});
}

import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import {Button} from "@/components/ui/button";
import {DeleteIcon} from "lucide-react";
import DataTable, {DataTableMeta} from "@/components/dataTable";
import {Controller, useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Switch} from "@/components/ui/switch";
import {Separator} from "@/components/ui/separator";
import {z} from "zod/v4";
import { format } from "date-fns";
import {Calendar} from "@/components/ui/calendar";
import {MenuItem} from "@/app/manager/menuitems/columns";

export type InventoryItem = {
	id: number,
	itemname: string,
	amount: number,
	expirationdate: Date
}

export const columns: ColumnDef<InventoryItem>[] = [
	{
		accessorKey: "id",
		header: "ID",
	},
	{
		accessorKey: "itemname",
		header: "Name",
	},
	{
		accessorKey: "amount",
		header: "Amount",
	},
	{
		accessorKey: "expirationdate",
		header: "Expiration date",
	},
	{
		id: "delete",
		cell: ({row, table}) => {
			const menuItem = row.original;
			const [waitingForDB, setWaitingForDB] = useState(false);

			return (
				<Button
					disabled={waitingForDB}
					onClick={() => {
						setWaitingForDB(true);
						deleteInventoryItem(menuItem.id).then(() => {
							console.log("delete action complete");
							(table.options.meta as DataTableMeta).deleteRowFromState(row.index);
							setWaitingForDB(false);
						});
					}}
					size="icon"
					variant="destructive"
				>
					<DeleteIcon />
				</Button>
			)
		}
	},
];

async function pushInventoryItemToDB(data: any) {
	const response = await fetch(
		"/api/data?table=inventory",
		{
			method: "POST",
			body: JSON.stringify(data),
			headers: {
				"Content-Type": "application/json"
			}
		}
	);
	if (!response.ok) {
		throw new Error("Failed to push order to database.");
	}
}

const formSchema = z.object({
	id: z.coerce
		.number()
		.int()
		.positive(),
	itemname: z
		.string()
		.min(2, "Item name must be at least 2 characters")
		.max(64, "Item name must be at most 64 characters"),
	amount: z.coerce
		.number()
		.positive(),
	expirationdate: z.coerce
		.date(),
})

export function InventoryTable({data}: {data: InventoryItem[]}) {
	const [date, setDate] = useState<Date>(new Date());

	const form = useForm({
		resolver: zodResolver(formSchema),
		defaultValues: {
			id: 0,
			itemname: "",
			amount: 0,
			expirationdate: new Date(),
		}
	});

	function onAddSubmit(data: z.infer<typeof formSchema>) {
		data.expirationdate = date;
		console.log(data);
		pushInventoryItemToDB(data);
	}

	// @ts-ignore
	// @ts-ignore
	return (
		<div>
			<div>
				<Popover>
					<PopoverTrigger asChild>
						<Button>Add row</Button>
					</PopoverTrigger>
					<PopoverContent>
						<div>
							<form id="add-form" onSubmit={form.handleSubmit(onAddSubmit)} className="flex flex-col gap-4">
								<FieldGroup>
									<Controller
										name="id"
										control={form.control}
										render={({field, fieldState}) => (
											<Field data-invalid={fieldState.invalid}>
												<FieldLabel htmlFor="add-form-id">ID</FieldLabel>
												<Input
													{...field}
													value={field.value as string}
													id="add-form-id"
													aria-invalid={fieldState.invalid}
													placeholder="Item ID"
													autoComplete="off"
												/>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]}/>
												)}
											</Field>
										)}
									/>
									<Controller
										name="itemname"
										control={form.control}
										render={({field, fieldState}) => (
											<Field data-invalid={fieldState.invalid}>
												<FieldLabel htmlFor="add-form-itemname">Item Name</FieldLabel>
												<Input
													{...field}
													id="add-form-itemname"
													aria-invalid={fieldState.invalid}
													placeholder="Item Name"
													autoComplete="off"
												/>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]}/>
												)}
											</Field>
										)}
									/>
									<Controller
										name="amount"
										control={form.control}
										render={({field, fieldState}) => (
											<Field data-invalid={fieldState.invalid}>
												<FieldLabel htmlFor="add-form-cost">Cost</FieldLabel>
												<Input
													{...field}
													value={field.value as string}
													id="add-form-cost"
													aria-invalid={fieldState.invalid}
													placeholder="Item Amount"
													autoComplete="off"
												/>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]}/>
												)}
											</Field>
										)}
									/>
									<Controller
										name="expirationdate"
										control={form.control}
										render={({field, fieldState}) => (
											<Field data-invalid={fieldState.invalid}>
												<FieldLabel htmlFor="date-picker-simple">Date</FieldLabel>
												<Popover>
													<PopoverTrigger asChild>
														<Button
															variant="outline"
															id="date-picker-simple"
															className="justify-start"
														>
															{date ? format(date, "PPP") : <span>Pick a date</span>}
														</Button>
													</PopoverTrigger>
													<PopoverContent>
														<Calendar
															mode="single"
															selected={date}
															onSelect={setDate}
															defaultMonth={date}
															required={true}
														/>
													</PopoverContent>
												</Popover>
											</Field>
										)}
									/>
								</FieldGroup>
								<Separator/>
								<FieldGroup>
									<Field>
										<Button type="submit">
											Add Item
										</Button>
									</Field>
								</FieldGroup>
							</form>
						</div>
					</PopoverContent>
				</Popover>
			</div>
			<DataTable columns={columns} data={data}/>
		</div>
	);
}
