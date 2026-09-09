import type { Metadata } from "next";
import AboutPageClient from "./AboutPageClient";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about GradPath AI — the AI study buddy and academic strategist designed for GTU engineering students to ace exams and retain knowledge.",
};

export default function AboutPage() {
  return <AboutPageClient />;
}
