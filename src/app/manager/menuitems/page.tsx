import ManagerHeader from "@/app/manager/shared/managerHeader";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import MenuItemsTable, { MenuItem } from "@/app/manager/menuitems/columns";
import { queryTable } from "@/app/api/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";

async function getMenuItems(): Promise<MenuItem[]> {
	const rows = await queryTable('menu_items');
	return Array.isArray(rows) ? rows : [];
}

export default async function MenuItemsPage() {
	const session = await getServerSession(authOptions);
	if (!session) redirect("/login?callbackUrl=/manager/menuitems");

	const menuItems = await getMenuItems();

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
							<BreadcrumbLink href="/manager/menuitems" className="align-center">
								Menu Items
							</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			}/>
			<div className="mx-4 my-4">
				<MenuItemsTable data={menuItems}/>
			</div>
			<div className="shrink-0 h-128">
				test
			</div>
		</main>
	)
}
