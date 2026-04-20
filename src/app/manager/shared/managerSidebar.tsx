"use client";

import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup, SidebarGroupLabel,
	SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar"
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar";
import { HomeIcon, LogOutIcon, ScrollTextIcon } from "lucide-react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export function ManagerSidebar({...props}: React.ComponentProps<typeof Sidebar>) {
	const { data: session } = useSession();
	const name = session?.user?.name ?? "Manager";
	const email = session?.user?.email ?? "";
	const image = session?.user?.image ?? undefined;
	const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

	return (
		<Sidebar {...props}>
			<SidebarHeader>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton size="lg" asChild>
							<Link href="/manager">
								<ScrollTextIcon/>
								<span className="text-lg">Manager View</span>
							</Link>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>
			<SidebarContent>
				<SidebarGroup>
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton asChild>
								<Link href="/manager"><HomeIcon className="size-4" />Home</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarGroup>
				<SidebarGroup>
					<SidebarGroupLabel>Restaurant</SidebarGroupLabel>
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton asChild>
								<Link href="/manager/menuitems">Menu Items</Link>
							</SidebarMenuButton>
							<SidebarMenuButton asChild>
								<Link href="/manager/inventory">Inventory</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarGroup>
				<SidebarGroup>
					<SidebarGroupLabel>Personnel</SidebarGroupLabel>
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton asChild>
								<Link href="/manager/employees">Employees</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarGroup>
				<SidebarGroup>
					<SidebarGroupLabel>Reports</SidebarGroupLabel>
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton asChild>
								<Link href="/manager/xreport">X-Report</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
						<SidebarMenuItem>
							<SidebarMenuButton asChild>
								<Link href="/manager/zreport">Z-Report</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
						<SidebarMenuItem>
							<SidebarMenuButton asChild>
								<Link href="/manager/productusage">Product Usage</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarGroup>
			</SidebarContent>
			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem className="flex flex-row gap-2 items-center">
						<Avatar className="size-8">
							<AvatarImage src={image} alt={name} />
							<AvatarFallback className="size-8">{initials}</AvatarFallback>
						</Avatar>
						<div className="grid flex-1 text-left text-sm leading-tight">
							<span className="truncate font-medium">{name}</span>
							<span className="truncate text-xs text-muted-foreground">{email}</span>
						</div>
						<SidebarMenuButton className="size-8" onClick={() => signOut({ callbackUrl: "/" })}>
							<LogOutIcon/>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>
	)
}
