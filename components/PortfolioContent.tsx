"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { addMissingArtworkEditions, artworkCollectionVersion, defaultPortfolioConfig, portfolioConfigSchema, type PortfolioConfig } from "@/lib/portfolio-config";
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
        const hasNewCollection = response.headers.get("X-Portfolio-Print-Collection") === artworkCollectionVersion;
        setContent(hasNewCollection ? parsed.data : addMissingArtworkEditions(parsed.data));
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
