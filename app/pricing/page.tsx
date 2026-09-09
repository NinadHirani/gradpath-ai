import type { Metadata } from "next";
import PricingPageClient from "./PricingPageClient";

export const metadata: Metadata = {
  title: "Pricing Plans",
  description: "Affordable, transparent pricing plans for GTU engineering students. Access unlimited AI chat, PYQ paper analysis, and SRS spaced repetition study tools.",
};

export default function PricingPage() {
  return <PricingPageClient />;
}
