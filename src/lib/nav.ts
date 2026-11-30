import {
  BarChart3,
  FileText,
  History,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Users,
} from "lucide-react";

import type { Role } from "./role";

const OWNER_ONLY: readonly Role[] = ["owner"];
const EVERYONE: readonly Role[] = ["owner", "salesperson"];

// `primary` items sit in the mobile bottom bar; the rest live under "More".
export const NAV_ITEMS = [
  { to: "/dashboard", label: "nav.dashboard", short: "nav.dashboard", icon: LayoutDashboard, roles: EVERYONE, primary: true },
  { to: "/products", label: "nav.products", short: "nav.products", icon: Package, roles: EVERYONE, primary: true },
  { to: "/purchases", label: "nav.purchases", short: "nav.purchases", icon: ShoppingCart, roles: OWNER_ONLY, primary: false },
  { to: "/sales", label: "nav.sales", short: "nav.salesShort", icon: FileText, roles: EVERYONE, primary: true },
  { to: "/customers", label: "nav.customers", short: "nav.customersShort", icon: Users, roles: EVERYONE, primary: true },
  { to: "/stock-history", label: "nav.stockHistory", short: "nav.stockHistory", icon: History, roles: EVERYONE, primary: false },
  { to: "/analytics", label: "nav.analytics", short: "nav.analytics", icon: BarChart3, roles: OWNER_ONLY, primary: false },
  { to: "/settings", label: "nav.settings", short: "nav.settings", icon: Settings, roles: EVERYONE, primary: false },
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];

export function navForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
