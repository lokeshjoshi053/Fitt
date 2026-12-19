import type { ReactNode } from "react";
import { Fx } from "@/components/fx/fx";
import { Nav } from "@/components/nav";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Fx />
      <Nav />
      <main className="mx-auto w-full max-w-[1800px] px-4 pb-40 md:pl-[calc(15rem+2rem)] md:pr-10 md:pb-20">{children}</main>
    </>
  );
}
