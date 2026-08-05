import { Link } from '@inertiajs/react';
import {
    FileCheck2,
    FileText,
    LayoutGrid,
    Package,
    Plus,
    Receipt,
    Settings,
    Users,
    Wallet,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Button } from '@/components/ui/button';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    { title: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { title: 'Invoices', href: '/invoices', icon: FileText },
    { title: 'Quotations', href: '/quotations', icon: FileCheck2 },
    { title: 'Clients', href: '/clients', icon: Users },
    { title: 'Inventory', href: '/inventory', icon: Package },
    { title: 'Expenses', href: '/expenses', icon: Wallet },
    { title: 'Reports', href: '/reports', icon: Receipt },
    { title: 'Settings', href: '/settings', icon: Settings },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset" side="left">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup className="px-2 py-0">
                    <Button asChild className="w-full justify-start gap-2">
                        <Link href="/invoices/create" prefetch>
                            <Plus className="size-4" />
                            <span className="group-data-[collapsible=icon]:hidden">Create Invoice</span>
                        </Link>
                    </Button>
                </SidebarGroup>
                <NavMain items={mainNavItems} label="Platform" />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
