import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { TemaMarca } from "@/components/landing/TemaMarca";
import { ReportProblemButton } from "@/components/support/ReportProblemButton";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <DashboardNavbar />
      <TemaMarca>
        {children}
        <ReportProblemButton />
      </TemaMarca>
    </>
  );
}
