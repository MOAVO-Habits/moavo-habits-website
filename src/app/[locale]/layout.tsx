import type { Metadata } from "next";
import type { ReactNode } from "react";
import Script from "next/script"; // ★ 추가
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { pretendard, lobster, plaster } from "@/fonts";
import JsonLd from "@/components/JsonLd";
import AnalyticsClicks from "@/components/AnalyticsClicks";
import {
  organizationSchema,
  webSiteSchema,
  founderSchema,
  SITE,
} from "@/lib/schema";
import { openGraphBase } from "@/lib/seo";
import "../globals.css";

const GA_ID = "G-HSK22G9S6M"; // ★ 추가
const NAVER_WA_ID = "908b14d641d980"; // Naver Analytics site ID (public)

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });

  const title = t("title");
  const description = t("description");

  // No canonical / hreflang / og:url here: they would be inherited by every
  // page. Each page sets its own (see pageMetadata in lib/seo.ts, and the
  // blog routes).
  return {
    metadataBase: new URL(SITE.url),
    title,
    description,
    openGraph: openGraphBase({ locale, title, description }),
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE.url}/logo/logo-icon.png`],
    },
    verification: {
      other: {
        "naver-site-verification": "2b0bec4705d11d28b01e23b7f4d428185b5ef572",
      },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${pretendard.variable} ${lobster.variable} ${plaster.variable}`}
    >
      <body className="min-h-screen bg-pure-white font-sans text-rich-black antialiased">
        <JsonLd
          data={[
            organizationSchema({ locale }),
            webSiteSchema(),
            founderSchema(),
          ]}
        />
        <AnalyticsClicks locale={locale} />
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>

        {/* ★ 추가: Google Analytics */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_ID}');
          `}
        </Script>

        {/* Naver Analytics: wcslog.js must be loaded before wcs_do() runs. An
            onLoad handler can't be passed from a Server Component, so the inline
            script loads wcslog.js itself and calls wcs_do() once it has loaded. */}
        <Script id="naver-analytics" strategy="afterInteractive">
          {`
            window.wcs_add = window.wcs_add || {};
            window.wcs_add["wa"] = "${NAVER_WA_ID}";
            var naverScript = document.createElement("script");
            naverScript.src = "https://wcs.pstatic.net/wcslog.js";
            naverScript.async = true;
            naverScript.onload = function () {
              if (window.wcs) { window.wcs_do(); }
            };
            document.head.appendChild(naverScript);
          `}
        </Script>
      </body>
    </html>
  );
}
