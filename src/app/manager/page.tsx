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
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";

export default async function ManagerPage() {
	const session = await getServerSession(authOptions);
	if (!session) {
		redirect("/login?callbackUrl=/manager");
	}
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