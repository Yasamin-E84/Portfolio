"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { defaultPortfolioConfig, portfolioConfigSchema, type PortfolioConfig } from "@/lib/portfolio-config";
import type { Locale } from "@/lib/content";

const PortfolioContext = createContext(defaultPortfolioConfig);

export function PortfolioContentProvider({ children, locale }: { children: React.ReactNode; locale: Locale }) {
  const [content, setContent] = useState<PortfolioConfig>(defaultPortfolioConfig);
  useEffect(() => {
    const endpoint = process.env.NEXT_PUBLIC_CONTENT_API || "/api/content";
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, mode: "cors" })
      .then(async (response) => {
        if (!response.ok) return;
        const parsed = portfolioConfigSchema.safeParse(await response.json());
        if (!parsed.success) return;
        const published = parsed.data;
        if (process.env.NEXT_PUBLIC_STATIC_SITE === "1" && !response.headers.has("X-Portfolio-Print-Collection")) {
          const localPrints = defaultPortfolioConfig.artworks.filter(({ id }) =>
            (id === "illustrator-banner-mockup" || id === "illustrator-flyer-mockup") &&
            !published.artworks.some((artwork) => artwork.id === id));
          published.artworks.push(...localPrints);
        }
        setContent(published);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(() => {
    document.title = content.settings.seoTitle[locale];
    const meta = document.querySelector('meta[name="description"]');
    meta?.setAttribute("content", content.settings.seoDescription[locale]);
  }, [content, locale]);
  return <PortfolioContext.Provider value={content}>{children}</PortfolioContext.Provider>;
}

export function usePortfolioContent() { return useContext(PortfolioContext); }
