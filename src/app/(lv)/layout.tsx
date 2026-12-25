import SiteShell, { shellMetadata } from "@/views/SiteShell";

export { viewport } from "@/views/SiteShell";

export const generateMetadata = () => shellMetadata("lv");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteShell locale="lv">{children}</SiteShell>;
}
