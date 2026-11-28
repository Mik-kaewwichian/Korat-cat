import React, { Suspense } from "react";
import { TrackOrderClient } from "@/components/store/TrackOrderClient";

export const dynamic = "force-dynamic";

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-navy/60">กำลังโหลด...</div>}>
      <TrackOrderClient />
    </Suspense>
  );
}
