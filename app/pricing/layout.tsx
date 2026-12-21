import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Pricing: free tracking, Auto Apply credits",
  description:
    "Internship search and tracking are free. Auto Apply credits are $1 for 10 applications.",
  path: "/pricing",
  keywords: [
    "internship tracker pricing",
    "auto apply internships",
    "free internship tracker",
  ],
});

export default function PricingLayout({ children }: { children: ReactNode }) {
  return children;
}
