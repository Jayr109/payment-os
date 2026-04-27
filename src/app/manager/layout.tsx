import {ManagerSidebar} from "@/app/manager/shared/managerSidebar";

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