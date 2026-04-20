"use client"

import {updateTable} from "@/utils/db/updateTable";

async function deleteInventoryItem(inventoryItemId: number) {
	return fetch("/api/menuitems/delete", {
		method: "POST",
		body: JSON.stringify({
			tableName: "inventory",
			conditionCol: "uid",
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
import {DataTableMeta} from "@/components/dataTable";
import {DeleteIcon} from "lucide-react";

export type Employee = {
	uid: number,
	employee_name: string,
	status: string
}

export const columns: ColumnDef<Employee>[] = [
	{
		accessorKey: "uid",
		header: "ID",
	},
	{
		accessorKey: "employee_name",
		header: "Name",
	},
	{
		accessorKey: "status",
		header: "Status",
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
						deleteInventoryItem(menuItem.uid).then(() => {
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

