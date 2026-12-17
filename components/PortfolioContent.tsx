"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  addMissingArtworkEditions,
  artworkCollectionVersion,
  defaultPortfolioConfig,
  portfolioConfigSchema,
  type PortfolioConfig,
} from "@/lib/portfolio-config";
import type { Locale } from "@/lib/content";

// Match the published reel selection during hydration and offline use.
const previewClipIds = [
  "ys-orrery",
  "ys-transit",
  "brew-4",
  "brew-5",
  "brew-reel-1",
  "brew-reel-2",
  "brew-reel-3",
];
const previewRank = (id: string) => {
  const rank = previewClipIds.indexOf(id);
  return rank < 0 ? previewClipIds.length : rank;
};
const previewContent = {
  ...defaultPortfolioConfig,
  motion: defaultPortfolioConfig.motion
    .filter(({ id }) => !/^(ys-|brew-)/.test(id) || previewClipIds.includes(id))
    .sort((a, b) => previewRank(a.id) - previewRank(b.id)),
};
const PortfolioContext = createContext(previewContent);

export function PortfolioContentProvider({
  children,
}: {
  children: React.ReactNode;
  locale: Locale;
}) {
  const [content, setContent] = useState<PortfolioConfig>(previewContent);
  useEffect(() => {
    const endpoint = process.env.NEXT_PUBLIC_CONTENT_API || "/api/content";
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, mode: "cors" })
      .then(async (response) => {
        if (!response.ok) return;
        const parsed = portfolioConfigSchema.safeParse(await response.json());
        if (!parsed.success) return;
        const hasNewCollection =
          response.headers.get("X-Portfolio-Print-Collection") ===
          artworkCollectionVersion;
        setContent(
          hasNewCollection
            ? parsed.data
            : addMissingArtworkEditions(parsed.data),
        );
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return (
    <PortfolioContext.Provider value={content}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolioContent() {
  return useContext(PortfolioContext);
}
