import DriverConsole from "@/components/DriverConsole";
import { requireRole } from "@/lib/auth";
import { ZONES } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function DriverDashboardPage() {
  const user = await requireRole(["driver"]);
  return <DriverConsole driverName={user.name} zones={ZONES} />;
}
