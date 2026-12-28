import type { Metadata } from "next";
import PricingPageClient from "./PricingPageClient";

export const metadata: Metadata = {
  title: "Pricing Plans",
  description: "Affordable, transparent pricing plans for GTU engineering students. Explore academic study tools and the proposed test-mode usage allowances.",
};

export default function PricingPage() {
  return <PricingPageClient />;
}
