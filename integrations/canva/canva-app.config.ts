// Build settings for the Hueloop app in Canva. The app bundles the same engine as the site
// (the repository's js/ folder, imported as "hueloop/…"), so its backgrounds are drawn right in
// Canva's panel. HUELOOP_HOST is the site the app talks to (its preset pictures and
// /api/canva); set it to a local address to try the app against `wrangler pages dev`.
import path from "node:path";
import { defineConfig } from "@canva/app-scripts";

const engine = path.resolve(process.cwd(), "../../js");
const host = (process.env.HUELOOP_HOST || "https://hueloop.app").replace(
  /\/+$/,
  "",
);

export default defineConfig({
  config: (rsbuildConfig) => {
    rsbuildConfig.resolve = {
      ...rsbuildConfig.resolve,
      alias: {
        ...(rsbuildConfig.resolve?.alias as Record<string, string>),
        hueloop: engine,
      },
    };
    rsbuildConfig.source = {
      ...rsbuildConfig.source,
      define: {
        ...rsbuildConfig.source?.define,
        HUELOOP_HOST: JSON.stringify(host),
      },
    };
    // The site's export code builds file addresses at run time (new URL(…, import.meta.url)) for
    // the Studio's wallpaper downloads, which the app doesn't use: leave them as they are instead
    // of copying the whole engine folder next to the app.
    const tools = (rsbuildConfig.tools ||= {});
    const previous = tools.rspack;
    tools.rspack = [
      ...(Array.isArray(previous) ? previous : previous ? [previous] : []),
      (config) => {
        const parser = ((config.module ||= {}).parser ||= {});
        parser.javascript = { ...parser.javascript, url: false };
      },
    ];
    return rsbuildConfig;
  },
});
