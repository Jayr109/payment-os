"use client"

import {Checkbox} from "@/components/ui/checkbox";
import {ColumnDef} from "@tanstack/react-table";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {DeleteIcon} from "lucide-react";
import DataTable, {DataTableMeta} from "@/components/dataTable";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel} from "@/components/ui/field";
import {z} from "zod/v4";
import {Controller, useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {Input} from "@/components/ui/input";
import {Switch} from "@/components/ui/switch";
import {Separator} from "@/components/ui/separator";
import {toast} from "sonner";

export async function setMenuItemActive(menuItemId: number, active: boolean) {
	return fetch("/api/update", {
		method: "POST",
		body: JSON.stringify({
			tableName: "menu_items",
			colToUpdate: "active",
			newValue: active ? "true" : "false",
			conditionCol: "id",
			conditionVal: menuItemId.toString(),
		}),
		headers: {
			"Content-Type": "application/json",
		}
	});
}

export async function setMenuItemFeatured(menuItemId: number, featured: boolean) {
	return fetch("/api/update", {
		method: "POST",
		body: JSON.stringify({
			tableName: "menu_items",
			colToUpdate: "featured",
			newValue: featured ? "true" : "false",
			conditionCol: "id",
			conditionVal: menuItemId.toString(),
		}),
		headers: {
			"Content-Type": "application/json",
		}
	});
}

async function deleteMenuItem(menuItemId: number) {
	return fetch("/api/menuitems/delete", {
		method: "POST",
		body: JSON.stringify({
			tableName: "menu_items",
			conditionCol: "id",
			conditionVal: menuItemId.toString(),
		}),
		headers: {
			"Content-Type": "application/json",
		}
	});
}

export type MenuItem = {
	id: number,
	itemname: string,
	cost: number,
	active: boolean,
	category: string,
	featured: boolean,
}

export const columns: ColumnDef<MenuItem>[] = [
	{
		accessorKey: "id",
		header: "ID",
	},
	{
		accessorKey: "itemname",
		header: "Name",
	},
	{
		accessorKey: "cost",
		header: "Cost",
	},
	{
		accessorKey: "category",
		header: "Category",
	},
	{
		accessorKey: "active",
		header: "Active",
		cell: ({ row, getValue, renderValue, table, column}) => {
			const menuItem = row.original;
			const [checkboxState, setCheckboxState] = useState(menuItem.active);

			const [waitingForDB, setWaitingForDB] = useState(false);

			return (
				<Checkbox
					checked={checkboxState}
					disabled={waitingForDB}
					onCheckedChange={(value) => {
						console.log(`menu item id ${menuItem.id} enabled changed to ${value.valueOf()}`);
						setCheckboxState(!checkboxState);
						setWaitingForDB(true)
						setMenuItemActive(menuItem.id, value.valueOf() as boolean).then(() => {setWaitingForDB(false)});
					}}
				/>
			)
		}
	},
	{
		accessorKey: "featured",
		header: "Featured",
		cell: ({ row, getValue, renderValue, table, column}) => {
			const menuItem = row.original;
			const [checkboxState, setCheckboxState] = useState(menuItem.featured);

			const [waitingForDB, setWaitingForDB] = useState(false);

			return (
				<Checkbox
					checked={checkboxState}
					disabled={waitingForDB}
					onCheckedChange={(value) => {
						console.log(`menu item id ${menuItem.id} featured changed to ${value.valueOf()}`);
						setCheckboxState(!checkboxState);
						setWaitingForDB(true)
						setMenuItemFeatured(menuItem.id, value.valueOf() as boolean).then(() => {setWaitingForDB(false)});
					}}
				/>
			)
		}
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
						deleteMenuItem(menuItem.id).then(() => {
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

async function pushMenuItemToDB(menuItem: MenuItem) {
	const response = await fetch(
		"/api/menuitems/add",
		{
			method: "POST",
			body: JSON.stringify(menuItem),
			headers: {
				"Content-Type": "application/json"
			}
		}
	);

	if (!response.ok) {
		console.error("Failed to push order to database.");
		console.log(response);
	}
	return response;
}

const CATEGORIES = ["Tea", "Coffee", "Juice", "Slushee"] as const;

const formSchema = z.object({
	id: z.coerce
		.number()
		.int()
		.positive(),
	itemname: z
		.string()
		.min(2, "Item name must be at least 2 characters")
		.max(64, "Item name must be at most 64 characters"),
	cost: z.coerce
		.number()
		.positive(),
	category: z
		.enum(CATEGORIES),
	active: z
		.boolean(),
	featured: z
		.boolean(),
})

export default function MenuItemsTable({data}: {data: MenuItem[]}) {
	const [stateData, setData] = useState<MenuItem[]>(data);

	const form = useForm({
		resolver: zodResolver(formSchema),
		defaultValues: {
			id: 0,
			itemname: "",
			cost: 0,
			category: "Tea" as const,
			active: false,
			featured: false,
		}
	});

	function onAddSubmit(newItem: z.infer<typeof formSchema>) {
		console.log(newItem);
		toast.promise(
			() => new Promise<string>((resolve, reject) => {
				pushMenuItemToDB(newItem).then((response) => {
					if (response.ok) {
						const newData = stateData.concat(newItem);
						setData(newData);
						resolve("");
					} else {
						response.json().then((json) => reject(json.error));
					}
				});
			}),
			{
				loading: "Submitting item...",
				success: "Item created!",
				error: (response: string) => { return {
					message: "Error while creating item!",
					description: `${response}`,
				}},
				position: "top-center",
			}
		);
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
										name="cost"
										control={form.control}
										render={({field, fieldState}) => (
											<Field data-invalid={fieldState.invalid}>
												<FieldLabel htmlFor="add-form-cost">Cost</FieldLabel>
												<Input
													{...field}
													value={field.value as string}
													id="add-form-cost"
													aria-invalid={fieldState.invalid}
													placeholder="Cost"
													autoComplete="off"
												/>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]}/>
												)}
											</Field>
										)}
									/>
									<Controller
										name="category"
										control={form.control}
										render={({field, fieldState}) => (
											<Field data-invalid={fieldState.invalid}>
												<FieldLabel htmlFor="add-form-category">Category</FieldLabel>
												<select
													{...field}
													id="add-form-category"
													aria-invalid={fieldState.invalid}
													className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
												>
													{CATEGORIES.map((c) => (
														<option key={c} value={c}>{c}</option>
													))}
												</select>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]}/>
												)}
											</Field>
										)}
									/>
									<Controller
										name="active"
										control={form.control}
										render={({field, fieldState}) => (
											<Field data-invalid={fieldState.invalid} orientation="horizontal">
												<FieldContent>
													<FieldLabel htmlFor="add-form-active">Active</FieldLabel>
													<FieldDescription>
														Whether the item starts enabled
													</FieldDescription>
												</FieldContent>
												<Switch
													name={field.name}
													checked={field.value}
													onCheckedChange={field.onChange}
													aria-invalid={fieldState.invalid}
												/>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]}/>
												)}
											</Field>
										)}
									/>
									<Controller
										name="featured"
										control={form.control}
										render={({field, fieldState}) => (
											<Field data-invalid={fieldState.invalid} orientation="horizontal">
												<FieldContent>
													<FieldLabel htmlFor="add-form-featured">Featured</FieldLabel>
												</FieldContent>
												<Switch
													name={field.name}
													checked={field.value}
													onCheckedChange={field.onChange}
													aria-invalid={fieldState.invalid}
												/>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]}/>
												)}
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
			<DataTable columns={columns} data={stateData}/>
		</div>
	);
}

