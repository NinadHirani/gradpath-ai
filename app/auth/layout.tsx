/**
 * Auth layout — auth pages now render inside the sidebar shell.
 * This layout simply passes children through; the root layout
 * provides the sidebar. The auth page's own .auth-page CSS
 * handles the dark background and centering within gradpath-main.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
