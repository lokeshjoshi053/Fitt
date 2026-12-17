import type { ReactNode } from "react";
import { Nav } from "@/components/nav";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="ambient" aria-hidden />
      <Nav />
      <main className="mx-auto w-full max-w-[1800px] px-4 pb-40 md:pl-[calc(15rem+2rem)] md:pr-8 md:pb-16">{children}</main>
    </>
  );
}
