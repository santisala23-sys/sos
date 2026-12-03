import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { TemaMarca } from "@/components/landing/TemaMarca";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <DashboardNavbar />
      <TemaMarca>{children}</TemaMarca>
    </>
  );
}
