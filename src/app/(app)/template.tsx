import type { ReactNode } from "react";

/** Re-mounts on every navigation, replaying the shutter and the content rise. Pure CSS, so it works before hydration. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="curtain" aria-hidden />
      <div className="rise">{children}</div>
    </>
  );
}
