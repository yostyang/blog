import type { Metadata } from "next";
import { macApps } from "@/lib/apps";
import { site } from "@/lib/site";
import "./apps.css";

const description =
  "约斯特普通自己写的三款 Mac 软件：Mac一键优化、文件管家和分寸。功能、版本和下载都来自各自的仓库。";

export const metadata: Metadata = {
  title: "软件",
  description,
  alternates: { canonical: "/apps" },
  openGraph: {
    title: `软件｜${site.name}`,
    description,
  },
};

export default function AppsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "约斯特普通的 Mac 软件",
    itemListElement: macApps.map((app, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "SoftwareApplication",
        name: app.englishName ? `${app.name} ${app.englishName}` : app.name,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "macOS",
        softwareVersion: app.version,
        downloadUrl: app.download.href,
        url: app.links[0]?.href,
        author: { "@type": "Person", name: site.author },
      },
    })),
  };

  return (
    <main className="apps-page" id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="wrap">
        <header className="apps-hero">
          <p className="apps-kicker">macOS</p>
          <h1 className="page-title">三款自己写的 Mac 软件</h1>
          <p className="page-lede">
            菜单栏里看机器状态，双栏管理文件，把窗口放进分区。三款都是原生 Swift 应用，支持 macOS 13
            及以上，Apple 芯片和 Intel 都能用。
          </p>
        </header>

        <ul className="apps-index">
          {macApps.map((app) => (
            <li key={app.id}>
              <a href={`#${app.id}`}>
                <img src={app.icon.src} alt="" width={48} height={48} />
                <span className="apps-index-name">
                  <strong>{app.name}</strong>
                  {app.englishName ? <span className="apps-en">{app.englishName}</span> : null}
                </span>
                <span className="apps-index-version num">{app.versionLabel}</span>
                <span className="apps-index-blurb">{app.blurb}</span>
              </a>
            </li>
          ))}
        </ul>

        {macApps.map((app) => (
          <article className="apps-block" id={app.id} key={app.id}>
            <header className="apps-block-head">
              <img className="apps-icon" src={app.icon.src} alt={app.icon.alt} width={84} height={84} />
              <div>
                <h2>
                  {app.name}
                  {app.englishName ? <span className="apps-en">{app.englishName}</span> : null}
                </h2>
                <p className="apps-meta">
                  <span className="tag">{app.versionLabel}</span>
                  <span>{app.platform}</span>
                </p>
                <p className="apps-summary">{app.summary}</p>
                <div className="apps-actions">
                  <External className="btn" href={app.download.href}>
                    {app.download.label}
                  </External>
                  {app.links.map((link) => (
                    <External key={link.href} href={link.href}>
                      {link.label}
                    </External>
                  ))}
                </div>
                <p className="apps-note">{app.note}</p>
              </div>
            </header>

            {app.shot ? (
              <figure className="apps-shot">
                <picture>
                  <source media="(prefers-color-scheme: dark)" srcSet={app.shot.dark} />
                  <img
                    src={app.shot.light}
                    alt={app.shot.alt}
                    width={app.shot.width}
                    height={app.shot.height}
                  />
                </picture>
                <figcaption>{app.shot.caption}</figcaption>
              </figure>
            ) : null}

            <ul className="apps-features">
              {app.features.map((feature) => (
                <li key={feature.title}>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </li>
              ))}
            </ul>
          </article>
        ))}

        <p className="apps-colophon">
          版本和功能以各仓库的 README 与 GitHub Release 为准。界面截图来自仓库里已有的产品素材。
        </p>
      </div>
    </main>
  );
}

function External({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a className={className} href={href} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}
