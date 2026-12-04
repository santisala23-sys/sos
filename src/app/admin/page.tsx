import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AdminLoading } from "@/components/admin/AdminUiParts";

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLoading label="Cargando panel..." />}>
      <AdminDashboard />
    </Suspense>
  );
}
