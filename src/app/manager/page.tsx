import {ManagerSidebar} from "@/app/manager/shared/managerSidebar";
import {SidebarInset} from "@/components/ui/sidebar";
import ManagerHeader from "@/app/manager/shared/managerHeader";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbSeparator
} from "@/components/ui/breadcrumb";

export default function ManagerPage() {
	return (
		<main className="flex flex-col w-full">
			<ManagerHeader breadcrumbs={
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink href="/manager" className="align-center">
								Manager
							</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			}/>
			<main>
				Manager Page
			</main>
		</main>
	)
}