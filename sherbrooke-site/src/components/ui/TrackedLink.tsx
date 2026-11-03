"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { track } from "@/lib/analytics/client";
import type { AnalyticsEventName, AnalyticsEvents } from "@/lib/analytics/events";

/** A Link that fires a typed analytics event on click (usable from server components). */
export function TrackedLink<E extends AnalyticsEventName>({
  event,
  props,
  onClick,
  ...rest
}: ComponentProps<typeof Link> & { event: E; props: AnalyticsEvents[E] }) {
  return (
    <Link
      {...rest}
      onClick={(e) => {
        track(event, props);
        onClick?.(e);
      }}
    />
  );
}
