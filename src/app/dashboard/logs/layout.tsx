import { TemaMarca } from "@/components/landing/TemaMarca";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <TemaMarca>{children}</TemaMarca>;
}
