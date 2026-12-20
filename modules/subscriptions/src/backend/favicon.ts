import type { ModuleCtx } from "@mosaic/sdk";
import { Logo } from "../contract.ts";

const SERVICE = "https://www.google.com/s2/favicons";

/** the icon of a website as a small data URL, or nothing when it cannot be had */
export async function siteLogo(
  ctx: Pick<ModuleCtx, "http" | "logger">,
  url: string,
): Promise<string | undefined> {
  const { hostname } = new URL(url);
  try {
    const answer = await ctx.http.fetch({
      url: `${SERVICE}?domain=${encodeURIComponent(hostname)}&sz=64`,
      timeoutMs: 8000,
      maxBytes: 40_000,
    });
    if (answer.status !== 200 || !answer.headers["content-type"]?.startsWith("image/png"))
      return undefined;
    const logo = `data:image/png;base64,${Buffer.from(answer.body).toString("base64")}`;
    return Logo.safeParse(logo).success ? logo : undefined;
  } catch (error: unknown) {
    ctx.logger.info("a site icon was not read", { error: String(error) });
    return undefined;
  }
}
