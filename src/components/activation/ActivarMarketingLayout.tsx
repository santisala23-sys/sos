import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { getSession } from "@/lib/auth/session";

type ActivarMarketingLayoutProps = {
  children: React.ReactNode;
};

export async function ActivarMarketingLayout({
  children,
}: ActivarMarketingLayoutProps) {
  const session = await getSession();

  return (
    <>
      <MarketingNavbar
        variant="subpage"
        activationFlow
        sessionEmail={session?.email ?? null}
      />
      {session ? (
        <div className="border-b border-violet-200/80 bg-violet-50/90 px-4 py-3 text-center text-sm text-violet-950 sm:px-6">
          Sesión iniciada como{" "}
          <strong className="break-all font-bold text-violet-900">
            {session.email}
          </strong>
        </div>
      ) : null}
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </>
  );
}