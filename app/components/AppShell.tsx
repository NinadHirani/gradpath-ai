"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Exclude onboarding and auth pages from the standard layout shell
  const isStandalone = pathname.startsWith("/onboarding") || pathname.startsWith("/auth");

  if (isStandalone) {
    return <>{children}</>;
  }

  return (
    <div className="gradpath-shell">
      <Sidebar />
      <main className="gradpath-main">
        <TopBar />
        {children}
      </main>
    </div>
  );
}
