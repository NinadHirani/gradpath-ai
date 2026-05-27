import { redirect } from "next/navigation";

// This route is now merged into /pyq (PYQ Hub tab: "Pattern Insights")
export default function PYQAnalysisRedirect() {
  redirect("/pyq");
}
