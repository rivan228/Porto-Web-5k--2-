import BotClient from "./BotClient";
import { getSiteSettingsSafe } from "@/lib/siteSettings";

export async function generateMetadata() {
  const site = await getSiteSettingsSafe();
  const title = `AI Bot Simulator (Unlimited AI) — ${site.name}`;
  return {
    title,
    description:
      "Uji coba AI Bot Simulator interaktif yang terhubung langsung ke Unlimited Chat AI. Coba interaksi cerdas secara real-time.",
    openGraph: {
      title,
      description:
        "Uji coba AI Bot Simulator interaktif yang terhubung langsung ke Unlimited Chat AI.",
    },
  };
}

export default function BotPage() {
  return <BotClient />;
}
