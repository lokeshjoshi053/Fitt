"use client";

import { RefreshCw } from "lucide-react";
import { useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { recalculateReports } from "@/server/actions";

export function RecalculateButton() {
  const { pending, run } = useAction();
  return (
    <Button variant="outline" disabled={pending} onClick={() => run(recalculateReports, undefined, "Reports recalculated")}>
      <RefreshCw /> Recalculate
    </Button>
  );
}
