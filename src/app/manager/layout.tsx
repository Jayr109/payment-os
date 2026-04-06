import {ManagerSidebar} from "@/app/manager/shared/managerSidebar";
import {SidebarInset} from "@/components/ui/sidebar";

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <ManagerSidebar variant="sidebar"/>
            <>
                {children}
            </>
        </>
    );
}