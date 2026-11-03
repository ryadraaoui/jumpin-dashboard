"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/client";

export function ProgramViewTracker({ slug, cycle }: { slug: string; cycle: string }) {
  useEffect(() => track("program_view", { program_slug: slug, cycle }), [slug, cycle]);
  return null;
}
