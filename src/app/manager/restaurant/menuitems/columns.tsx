"use client"

import { ColumnDef } from "@tanstack/react-table";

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
	},
];

