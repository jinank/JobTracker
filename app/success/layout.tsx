import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Payment confirmed",
  description: "Your SuperInterns payment is confirmed.",
  path: "/success",
  noIndex: true,
});

export default function SuccessLayout({ children }: { children: ReactNode }) {
  return children;
}
