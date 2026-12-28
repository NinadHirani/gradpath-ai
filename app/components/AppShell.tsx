"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import RightChatSidebar from "./RightChatSidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Exclude onboarding and auth pages from the standard layout shell
  const isStandalone = pathname.startsWith("/onboarding") || pathname.startsWith("/auth");

  if (isStandalone) {
    return <div className="gradpath-standalone-shell">{children}</div>;
  }

  return (
    <div className="gradpath-shell">
      <Sidebar />
      <main className="gradpath-main">
        <TopBar />
        {children}
      </main>
      <Suspense fallback={null}>
        <RightChatSidebar />
      </Suspense>
    </div>
  );
}
