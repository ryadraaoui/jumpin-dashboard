"use client";

import Script from "next/script";
import { useEffect } from "react";
import { captureAttribution } from "@/lib/analytics/client";

/** Loads GTM (if configured) and records first-touch UTM attribution. */
export function AnalyticsBootstrap() {
  useEffect(() => captureAttribution(), []);
  const gtm = process.env.NEXT_PUBLIC_GTM_ID;
  if (!gtm || !/^GTM-[A-Z0-9]+$/.test(gtm)) return null;
  return (
    <Script id="gtm" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}
    </Script>
  );
}
