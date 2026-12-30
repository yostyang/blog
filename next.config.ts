import { readFileSync } from "fs";
import { join } from "path";
import type { NextConfig } from "next";

function escapePattern(source: string) {
  return source.replace(/[(){}:?+*]/g, "\\$&");
}

/** Browsers request non-ASCII paths percent-encoded. Next matches that raw path. */
function encodePath(source: string) {
  return source
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
}

function loadLegacyRedirects(): { source: string; destination: string; permanent: true }[] {
  try {
    const raw = JSON.parse(
      readFileSync(join(process.cwd(), "content/redirects.json"), "utf8"),
    ) as Record<string, string>;
    const rules: { source: string; destination: string; permanent: true }[] = [];
    for (const [source, destination] of Object.entries(raw)) {
      const encoded = escapePattern(encodePath(source));
      const plain = escapePattern(source);
      rules.push({ source: encoded, destination, permanent: true });
      if (plain !== encoded) {
        rules.push({ source: plain, destination, permanent: true });
      }
    }
    return rules;
  } catch {
    return [];
  }
}

/** Clean URLs for the self-hosted paper-playground games in public/. */
const gameRewrites: { source: string; destination: string }[] = [
  { source: "/apo-game", destination: "/apo-game/index.html" },
  { source: "/apo-game01", destination: "/apo-game01/index.html" },
  { source: "/apo-game02", destination: "/apo-game02/index.html" },
  { source: "/apo-game03", destination: "/apo-game03/index.html" },
  { source: "/apo-game04", destination: "/apo-game04/index.html" },
  { source: "/apo-game05", destination: "/apo-game05/index.html" },
  { source: "/apo-game05/intro", destination: "/apo-game05/intro.html" },
  { source: "/apo-game09", destination: "/apo-game09/index.html" },
  { source: "/apo-game10", destination: "/apo-game10/index.html" },
  { source: "/apo-game11", destination: "/apo-game11/index.html" },
  // One self-contained file: CSS and JS are inline, so the clean URL rewrites
  // straight to index.html, same as apo-game09–11.
  { source: "/apo-game14", destination: "/apo-game14/index.html" },
  // These link CSS, scripts, and other assets relatively and ship no <base>.
  // The redirects below keep the browser on the directory, same as /marathon/.
  { source: "/apo-game12/", destination: "/apo-game12/index.html" },
  { source: "/apo-game13/", destination: "/apo-game13/index.html" },
  { source: "/apo-game15/", destination: "/apo-game15/index.html" },
  { source: "/pencil-garden", destination: "/pencil-garden/index.html" },
  { source: "/pencil-garden/intro", destination: "/pencil-garden/intro.html" },
  { source: "/dayou", destination: "/dayou/index.html" },
  { source: "/moving", destination: "/moving/index.html" },
  { source: "/moving/game", destination: "/moving/game/index.html" },
];

/**
 * Clean URLs for the marathon mini-site. The .html links in the pages still work as files.
 * These files are served from public/marathon on this deployment. A project route must not
 * proxy /marathon/ to another host, or the pages lose CSS, scripts, and images.
 */
const marathonPages = ["exercises", "recomp", "nanjing", "tianjin", "september", "october"];

// public/images 下的文件名都带内容哈希（如 c043b0045903c751.png），内容变了文件名就变，
// 所以可以长期强缓存。
const HASHED_ASSET_CACHE = "public, max-age=31536000, immutable";
// 自托管游戏/迷你站的资源用固定文件名（如 intro.mp4），升级后 URL 不变，
// 只能用短期缓存 + 后台再验证，避免把旧版本钉死在浏览器里。
const FIXED_NAME_CACHE = "public, max-age=86400, stale-while-revalidate=604800";
const fixedNameDirs = [
  "apo-game",
  "apo-game01",
  "apo-game02",
  "apo-game03",
  "apo-game04",
  "apo-game05",
  "apo-game09",
  "apo-game10",
  "apo-game11",
  "apo-game12",
  "apo-game13",
  "apo-game14",
  "apo-game15",
  "dayou",
  "marathon",
  "moving",
  "pencil-garden",
  "sports",
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Marathon, apo-game12, apo-game13, and apo-game15 use relative URLs that only
  // resolve when the browser stays on the directory. Next's built-in rule sends
  // every trailing slash the other way, so turn that rule off and put the same
  // redirect back for every other path.
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: HASHED_ASSET_CACHE }],
      },
      ...fixedNameDirs.map((dir) => ({
        source: `/${dir}/:path*`,
        headers: [{ key: "Cache-Control", value: FIXED_NAME_CACHE }],
      })),
    ];
  },
  async rewrites() {
    return [
      ...gameRewrites,
      { source: "/sports", destination: "/sports/index.html" },
      { source: "/marathon/", destination: "/marathon/index.html" },
      ...marathonPages.map((page) => ({
        source: `/marathon/${page}`,
        destination: `/marathon/${page}.html`,
      })),
    ];
  },
  async redirects() {
    return [
      // Explicit old copies first, so /posts/旧稿.html skips the generic hop.
      ...loadLegacyRedirects(),
      { source: "/index.html", destination: "/", permanent: true },
      // The 70-topic library is a static file. Keep the .html path canonical.
      { source: "/ev-topics-70", destination: "/ev-topics-70.html", permanent: true },
      { source: "/about", destination: "/me", permanent: true },
      {
        source: "/posts/:slug.html",
        destination: "/posts/:slug",
        permanent: true,
      },
      // (?!/) keeps this from also matching /marathon/, which would loop.
      { source: "/marathon((?!/))", destination: "/marathon/", permanent: true },
      // apo-game12, apo-game13, and apo-game15 use relative assets, with no <base>.
      // (?!/) keeps /apo-game12/ itself from matching, which would loop.
      { source: "/apo-game12((?!/))", destination: "/apo-game12/", permanent: true },
      { source: "/apo-game13((?!/))", destination: "/apo-game13/", permanent: true },
      { source: "/apo-game15((?!/))", destination: "/apo-game15/", permanent: true },
      {
        source: "/:path((?!marathon(?:/|$)|apo-game12(?:/|$)|apo-game13(?:/|$)|apo-game15(?:/|$)).*)/",
        destination: "/:path",
        permanent: true,
      },
      { source: "/marathon/:path+/", destination: "/marathon/:path+", permanent: true },
    ];
  },
};

export default nextConfig;
