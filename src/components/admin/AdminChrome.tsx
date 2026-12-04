"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AdminSidebar, type AdminTab } from "@/components/admin/AdminSidebar";
import { adminUi } from "@/components/admin/adminUi";

export function AdminChrome({
  activeTab,
  children,
}: {
  activeTab: AdminTab;
  children: ReactNode;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [newTickets, setNewTickets] = useState(0);
  const [ordersToAttend, setOrdersToAttend] = useState(0);

  const loadOrderCount = useCallback(async () => {
    const res = await fetch("/api/admin/store-orders?count=1").catch(() => null);
    if (!res?.ok) return;
    setOrdersToAttend((await res.json()).attention ?? 0);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    loadOrderCount();
    const interval = setInterval(loadOrderCount, 60000);
    return () => clearInterval(interval);
  }, [loadOrderCount]);

  useEffect(() => {
    let cancelled = false;
    async function loadTicketCount() {
      const res = await fetch("/api/admin/tickets?status=nuevo").catch(() => null);
      if (!res?.ok) return;
      const data = await res.json();
      if (!cancelled) setNewTickets(data.counts?.nuevo ?? 0);
    }
    loadTicketCount();
    const interval = setInterval(loadTicketCount, 60000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  function goToTab(tab: AdminTab) {
    setMobileOpen(false);
    router.push(tab === "overview" ? "/admin" : `/admin?tab=${tab}`);
  }

  return (
    <div className={adminUi.shell}>
      <AdminSidebar
        tab={activeTab}
        onTabChange={goToTab}
        newTickets={newTickets}
        ordersToAttend={ordersToAttend}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />
      <main className={adminUi.main}>
        <div className={adminUi.page}>{children}</div>
      </main>
    </div>
  );
}