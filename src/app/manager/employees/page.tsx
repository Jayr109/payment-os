import ManagerHeader from "@/app/manager/shared/managerHeader";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import EmployeesTable, { Employee } from "@/app/manager/employees/columns";
import { queryTable } from "@/app/api/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";

async function getEmployees(): Promise<Employee[]> {
	const rows = await queryTable('employees');
	return Array.isArray(rows) ? rows : [];
}

export default async function EmployeesPage() {
	const session = await getServerSession(authOptions);
	if (!session) redirect("/login?callbackUrl=/manager/employees");

	const employees = await getEmployees();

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
							Personnel
						</BreadcrumbItem>
						<BreadcrumbSeparator/>
						<BreadcrumbItem>
							<BreadcrumbLink href="/manager/employees" className="align-center">
								Employees
							</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			}/>
			<div className="shrink-0 mx-4 my-4">
				<EmployeesTable data={employees}/>
			</div>
			<div className="">
				test
			</div>
		</main>
	)
}
