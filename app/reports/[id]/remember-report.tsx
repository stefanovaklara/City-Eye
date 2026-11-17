"use client";

import { useEffect } from "react";
import { saveMyReport } from "@/lib/my-reports";

/** Adds a just-submitted report to "My reports" on this device. Renders nothing. */
export default function RememberReport({ id }: { id: string }) {
  useEffect(() => {
    saveMyReport(id);
  }, [id]);
  return null;
}
