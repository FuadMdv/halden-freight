import { ChartNoAxesColumn, FileText, Fuel, Gauge, House, Receipt, Route, Warehouse } from "lucide-react";
import { PersonSwitch } from "@/components/PersonSwitch";
import { Shell, type NavItem } from "@/components/Shell";
import { getStore } from "@/server/store";
import { getViewer } from "@/server/viewer";
import { countWaiting } from "@/server/views";

const officeMenu = (waiting: number): NavItem[][] => [
  [
    { href: "/", label: "Today", icon: <House /> },
    { href: "/loads", label: "Return loads", icon: <Route />, count: waiting },
    { href: "/drivers", label: "Drivers", icon: <Gauge /> },
  ],
  [
    { href: "/trips", label: "Trips", icon: <FileText /> },
    { href: "/invoices", label: "Invoices", icon: <Receipt /> },
  ],
  [
    { href: "/lanes", label: "Lanes", icon: <ChartNoAxesColumn /> },
    { href: "/costs", label: "Costs", icon: <Fuel /> },
  ],
];
const driverMenu: NavItem[][] = [[{ href: "/my-trip", label: "My trip", icon: <Route /> }]];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [viewer, people] = await Promise.all([getViewer(), getStore().people()]);
  return (
    <Shell
      company="Halden Freight"
      city="Columbus, Ohio"
      mark={<Warehouse />}
      menu={viewer.role === "driver" ? driverMenu : officeMenu(await countWaiting())}
      person={<PersonSwitch people={people.map(({ id, name, role }) => ({ id, name, role }))} current={viewer.id} />}
    >
      {children}
    </Shell>
  );
}
