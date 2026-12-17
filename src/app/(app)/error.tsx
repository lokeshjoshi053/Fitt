"use client";

import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/card";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="pt-16">
      <Empty
        text="This page couldn't load. Check your connection and the database settings."
        action={<Button onClick={reset}>Try again</Button>}
      />
    </div>
  );
}
