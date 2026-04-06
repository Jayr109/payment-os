"use client";

import { Separator } from "@/components/ui/separator";
import { PanelLeftIcon } from "lucide-react";
import {Button} from "@/components/ui/button";
import {useSidebar} from "@/components/ui/sidebar";

export default function ManagerHeader({breadcrumbs}: {breadcrumbs: React.ReactNode}) {
	const {
		state,
		open,
		setOpen,
		openMobile,
		setOpenMobile,
		isMobile,
		toggleSidebar,
	} = useSidebar();

	return (
		<header className={"flex flex-row border-b w-full py-4 px-4 gap-4 items-center"}>
			<Button size="icon-lg" variant="secondary" onClick={() => {toggleSidebar();}}>
				<PanelLeftIcon/>
			</Button>
			<Separator orientation="vertical"/>
			{breadcrumbs}
		</header>
	)
}