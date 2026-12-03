import { TemaMarca } from "@/components/landing/TemaMarca";

type AdminBackgroundProps = {
  children: React.ReactNode;
};

export function AdminBackground({ children }: AdminBackgroundProps) {
  return (
    <TemaMarca>
      <div className="min-h-dvh bg-crema text-petroleo">{children}</div>
    </TemaMarca>
  );
}
