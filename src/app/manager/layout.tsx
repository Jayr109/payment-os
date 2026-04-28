import {ManagerSidebar} from "@/app/manager/shared/managerSidebar";
import {Toaster} from "@/components/ui/sonner";

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <ManagerSidebar variant="sidebar"/>
            <>
                {children}
            </>
            <Toaster/>
        </>
    );
}
