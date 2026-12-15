import { ContactoPageContent } from "@/components/marketing/ContactoPageContent";
import { HomeFooter } from "@/components/landing/HomeClosing";
import { TemaMarca } from "@/components/landing/TemaMarca";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { getSession } from "@/lib/auth/session";

export default async function ContactoPage() {
  const session = await getSession();
  const loggedIn = Boolean(session);

  return (
    <TemaMarca>
      {loggedIn ? <DashboardNavbar /> : null}
      <ContactoPageContent loggedIn={loggedIn} />
      {!loggedIn && (
        <div className="bg-petroleo">
          <HomeFooter base="/" />
        </div>
      )}
    </TemaMarca>
  );
}
