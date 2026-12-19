import AboutClient from "./AboutClient";
import { getSiteSettingsSafe } from "@/lib/siteSettings";

export async function generateMetadata() {
  const site = await getSiteSettingsSafe();
  return {
    title: `About — ${site.name}`,
    description: site.aboutBio || site.description,
  };
}

export default function AboutPage() {
  return <AboutClient />;
}
