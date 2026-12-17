"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export function PageTurnTransition() {
  const pathname = usePathname();
  const [turning, setTurning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useLayoutEffect(() => {
    const reset = () => {
      const id = location.hash.slice(1);
      if (id)
        document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };
    reset();
    const frame = requestAnimationFrame(reset);
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = (event.target as Element | null)?.closest(
        "a[href]",
      ) as HTMLAnchorElement | null;
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname === window.location.pathname ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      setTurning(true);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!turning) return;
    timer.current = setTimeout(() => setTurning(false), 340);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [turning]);

  return (
    <div
      className="page-turn-transition"
      data-active={turning ? "true" : "false"}
      aria-hidden="true"
    >
      <i />
    </div>
  );
}
