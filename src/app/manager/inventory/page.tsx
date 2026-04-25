import ManagerHeader from "@/app/manager/shared/managerHeader";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import DataTable from "@/components/dataTable";
import { columns, InventoryItem } from "@/app/manager/inventory/columns";
import { queryTable } from "@/app/api/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";

async function getInventory(): Promise<InventoryItem[]> {
	const rows = await queryTable('inventory');
	return Array.isArray(rows) ? rows : [];
}

export default async function InventoryPage() {
	const session = await getServerSession(authOptions);
	if (!session) redirect("/login?callbackUrl=/manager/inventory");

	const inventory = await getInventory();

	return (
		<main className={"flex flex-col w-full"}>
			<ManagerHeader breadcrumbs={
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink href="/manager" className="align-center">
								Manager
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator/>
						<BreadcrumbItem>
							Restaurant
						</BreadcrumbItem>
						<BreadcrumbSeparator/>
						<BreadcrumbItem>
							<BreadcrumbLink href="/manager/inventory" className="align-center">
								Inventory
							</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			}/>
			<div className="shrink-0 max-h-128 mx-4 my-4 rounded-lg border overflow-auto">
				<DataTable columns={columns} data={inventory}/>
			</div>
			<div className="">
				test
			</div>
		</main>
	)
}
