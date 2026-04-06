"use client"

import {updateTable} from "@/utils/db/updateTable";

export async function setMenuItemActive(menuItemId: number, active: boolean) {
	return fetch("/api/temp", {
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

import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import {Button} from "@/components/ui/button";
import {DeleteIcon} from "lucide-react";
import {DataTableMeta} from "@/components/dataTable";

export type MenuItem = {
	id: number,
	itemname: string,
	cost: number,
	active: boolean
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
						console.log(`menu item id ${menuItem.id} checked changed to ${value.valueOf()}`);
						setCheckboxState(!checkboxState);
						setWaitingForDB(true)
						setMenuItemActive(menuItem.id, value.valueOf() as boolean).then(() => {setWaitingForDB(false)});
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

