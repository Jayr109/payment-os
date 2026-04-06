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
import {DataTableMeta} from "@/components/dataTable";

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

