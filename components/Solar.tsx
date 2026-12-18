"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { planets, copy, type Locale } from "@/lib/content";
import { SkyDetails, Moons } from "./SkyDetails";
import { makeChart, type OrbitTarget, type SolarFrame } from "./solar-layout";
const Canvas = dynamic(() => import("./SolarCanvas"), { ssr: false });
function subscribeMotion(cb: () => void) {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", cb);
  return () => query.removeEventListener("change", cb);
}
export function Solar({ locale }: { locale: Locale }) {
  const router = useRouter();
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const [active, setActive] = useState(0),
    [ready, setReady] = useState(false),
    [noteVisible, setNoteVisible] = useState(false),
    [fallback, setFallback] = useState(false),
    [manualPause, setManualPause] = useState(false),
    [hover, setHover] = useState(false),
    [focus, setFocus] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const destination = useRef<OrbitTarget | null>(null);
  const lastFrame = useRef<SolarFrame | null>(null);
  const placement = useRef<{
    x: number;
    y: number;
    w: number;
    h: number;
    index: number;
  } | null>(null);
  const drawLine = useCallback(() => {
    const box = placement.current,
      frame = lastFrame.current,
      line = lineRef.current;
    if (!box || !frame || !line) return;
    const p = frame.points[box.index];
    const x = Math.max(box.x + 12, Math.min(p.x, box.x + box.w - 12));
    const y = Math.max(box.y + 12, Math.min(p.y, box.y + box.h - 12));
    const dx = x - p.x,
      dy = y - p.y;
    // When a note sits underneath a planet, start the leader below its caption.
    const underLabel = dy > 0 && Math.abs(dx) < dy;
    const start = underLabel ? p.radius + 56 : p.radius + 12;
    const fraction = Math.min(1, start / Math.max(1, Math.hypot(dx, dy)));
    if (fraction === 1) {
      line.removeAttribute("d");
      return;
    }
    const sx = p.x + dx * fraction,
      sy = p.y + dy * fraction;
    line.setAttribute(
      "d",
      `M${sx},${sy} Q${(sx + x) / 2 + 11},${(sy + y) / 2 - 9} ${x},${y}`,
    );
  }, []);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const orbitRefs = useRef<(SVGPathElement | null)[]>([]);
  const orbitsSvgRef = useRef<SVGSVGElement>(null);
  const dimensions = useRef({ width: 0, height: 0 });
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // One animation clock drives spheres, hit targets, labels, and the orbit drawings.
  const onFrame = useCallback(
    ({ points, width, height, moving = false }: SolarFrame) => {
      stageRef.current?.parentElement?.toggleAttribute("data-shifting", moving);
      lastFrame.current = { points, width, height };
      drawLine();
      const resized =
        dimensions.current.width !== width ||
        dimensions.current.height !== height;
      if (resized) {
        dimensions.current = { width, height };
        const chart = makeChart(width, height);
        orbitsSvgRef.current?.setAttribute("viewBox", `0 0 ${width} ${height}`);

        orbitRefs.current.forEach((path, index) =>
          path?.setAttribute("d", chart.path(index)),
        );
      }
      points.forEach((point, index) => {
        const button = buttonRefs.current[index];
        if (button) {
          if (resized)
            button.style.setProperty("--diameter", point.radius * 2 + "px");
          button.style.transform = `translate3d(${point.x}px,${point.y}px,0) translate(-50%,-50%)`;
        }
      });
    },
    [drawLine],
  );
  useEffect(() => {
    const stage = stageRef.current;
    if (!fallback || !stage) return;
    void import("./planet-ink").then(({ drawStill }) => {
      stage
        .querySelectorAll<HTMLCanvasElement>(".fallback-sphere canvas")
        .forEach((el, index) => {
          const { world, color } = planets[index];
          drawStill(el, color, index + 1, world);
        });
    });
    const observer = new ResizeObserver(() => {
      const width = stage.clientWidth,
        height = stage.clientHeight;
      onFrame({
        points: makeChart(width, height).points(
          0,
          true,
          destination.current?.angles,
        ),
        width,
        height,
      });
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [fallback, onFrame]);
  useEffect(
    () => () => {
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
      if (noteTimer.current) clearTimeout(noteTimer.current);
    },
    [],
  );
  function enterHover() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setHover(true);
  }
  function leaveHover() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setHover(false), 240);
  }
  const revealScene = useCallback(() => {
    setReady(true);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNoteVisible(true), 2000);
  }, []);
  const onReady = revealScene,
    onFailure = useCallback(() => {
      setFallback(true);
      revealScene();
    }, [revealScene]);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  useEffect(() => {
    const slot = document.getElementById("chart-privacy");
    if (!slot) return;
    const observer = new MutationObserver(() =>
      setPrivacyOpen(slot.childElementCount > 0),
    );
    observer.observe(slot, { childList: true });
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const stage = stageRef.current,
      card = privacyOpen
        ? document.querySelector<HTMLElement>("#chart-privacy .cookie-note")
        : noteRef.current;
    if (!stage || !card || (!noteVisible && !privacyOpen)) return;
    let lastSize = "";
    const position = () => {
      const width = stage.clientWidth,
        height = stage.clientHeight;
      if (width < 1030) {
        stage.parentElement?.removeAttribute("data-docked");
        destination.current = null;
        stage.parentElement?.removeAttribute("data-shifting");
        placement.current = null;
        return;
      }
      const w = card.offsetWidth,
        h = card.offsetHeight;
      const chart = makeChart(width, height);
      const labels = buttonRefs.current.map((b) => {
        const label = b!.querySelector<HTMLElement>(".planet-label")!;
        return { width: label.offsetWidth, height: label.offsetHeight };
      });
      const key = JSON.stringify([width, height, w, h, labels]);
      if (key === lastSize) return;
      lastSize = key;
      const { x, y, angles, dock } = chart.arrange(
        active,
        { width: w, height: h },
        labels,
        privacyOpen,
      );
      stage.parentElement?.toggleAttribute("data-docked", !!dock);
      const old = destination.current;
      const animate =
        !fallback && !reduced && old?.width === width && old.height === height;
      destination.current = { width, height, angles };
      stage.parentElement?.toggleAttribute(
        "data-shifting",
        !fallback &&
          (!animate ||
            angles.some((a, i) => Math.abs(a - old.angles[i]) > 0.001)),
      );
      if (fallback)
        onFrame({ width, height, points: chart.points(0, true, angles) });
      placement.current =
        privacyOpen || dock ? null : { x, y, w, h, index: active };
      card.style.setProperty("--note-x", x + "px");
      card.style.setProperty("--note-y", y + "px");
      drawLine();
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(stage);
    observer.observe(card);
    buttonRefs.current.forEach((button) => {
      if (button) observer.observe(button.querySelector(".planet-label")!);
    });
    return () => {
      observer.disconnect();
      placement.current = null;
    };
  }, [active, noteVisible, privacyOpen, drawLine, fallback, reduced, onFrame]);
  const paused = manualPause || hover || focus || reduced || privacyOpen;
  useEffect(() => {
    if (!noteVisible || paused) return;
    const interval = setInterval(() => {
      if (!document.hidden) setActive((i) => (i + 1) % planets.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [noteVisible, paused, active]);
  const c = copy[locale],
    planet = planets[active];
  return (
    <div
      className={`solar ${ready ? "is-ready" : ""} ${fallback ? "solar-fallback" : ""}`}
    >
      <div className="solar-stage" ref={stageRef}>
        <svg
          className="skill-orbits"
          ref={orbitsSvgRef}
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          {planets.map((p, i) => (
            <path
              key={p.id}
              ref={(node) => {
                orbitRefs.current[i] = node;
              }}
              className={active === i ? "active-orbit" : ""}
            />
          ))}
        </svg>
        {ready && <SkyDetails paused={paused} />}
        {noteVisible && !privacyOpen && (
          <svg className="planet-connector" aria-hidden="true">
            <path ref={lineRef} />
          </svg>
        )}
        {!fallback && (
          <Canvas
            active={active}
            destination={destination}
            reduced={reduced}
            paused={paused}
            onReady={onReady}
            onFailure={onFailure}
            onFrame={onFrame}
          />
        )}
        {!ready && (
          <span className="solar-loading" role="status">
            {locale === "en"
              ? "Bringing the universe into view…"
              : "در حال آماده‌سازی منظومه…"}
          </span>
        )}
        <div className="planet-controls" role="group" aria-label={c.solarHint}>
          {planets.map((p, i) => (
            <button
              key={p.id}
              ref={(node) => {
                buttonRefs.current[i] = node;
              }}
              data-planet={p.id}
              data-world={p.world}
              aria-label={
                locale === "en"
                  ? p.world + " · " + p.en
                  : p.worldFa + " · " + p.fa
              }
              disabled={!ready}
              className={`planet-button ${active === i ? "selected" : ""}`}
              style={
                {
                  left: 0,
                  top: 0,
                  "--planet-color": p.color,
                } as CSSProperties
              }
              aria-pressed={active === i}
              aria-controls={
                noteVisible && !privacyOpen ? "planet-card" : undefined
              }
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") {
                  setActive(i);
                  enterHover();
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") leaveHover();
              }}
              onFocus={(e) => {
                setActive(i);
                setFocus(e.currentTarget.matches(":focus-visible"));
              }}
              onBlur={() => setFocus(false)}
              onPointerDown={(e) => {
                setFocus(false);
                if (e.pointerType === "touch") setManualPause(true);
              }}
              onClick={() => router.push(`/${locale}/works?category=${p.id}`)}
              onKeyDown={(event) => {
                if (
                  !["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(
                    event.key,
                  )
                )
                  return;
                event.preventDefault();
                const delta = ["ArrowRight", "ArrowDown"].includes(event.key)
                  ? 1
                  : -1;
                const next = (i + delta + planets.length) % planets.length;
                buttonRefs.current[next]?.focus();
              }}
            >
              <Moons world={p.world} />
              {fallback && (
                <span className="fallback-sphere" aria-hidden="true">
                  <canvas width={144} height={144} />
                </span>
              )}
              <span
                className="planet-label"
                dir={locale === "fa" ? "rtl" : "ltr"}
              >
                <span className="planet-number" aria-hidden="true" dir="ltr">
                  {String(i + 1).padStart(2, "0")}{" "}
                  <span>{locale === "en" ? p.world : p.worldFa}</span>
                </span>
                {locale === "en" ? p.en : p.fa}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="chart-notes">
        <div id="chart-privacy" />
        <div
          ref={noteRef}
          hidden={!noteVisible || privacyOpen}
          className="planet-info is-positioned"
          id="planet-card"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") enterHover();
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") leaveHover();
          }}
          onFocus={(e) => setFocus(e.target.matches(":focus-visible"))}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
          }}
        >
          <div className="planet-info-header">
            <span className="planet-index" dir="ltr">
              {String(active + 1).padStart(2, "0")}{" "}
              <span>/ 0{planets.length}</span>
            </span>
            <p>{locale === "en" ? planet.levelEn : planet.levelFa}</p>
            <div className="chart-actions" dir="ltr">
              <button
                aria-label={locale === "en" ? "Previous planet" : "سیاره قبلی"}
                onClick={() =>
                  setActive((i) => (i + planets.length - 1) % planets.length)
                }
              >
                ←
              </button>
              {!reduced && (
                <button
                  className="orbit-toggle"
                  onClick={() => setManualPause((p) => !p)}
                  aria-label={manualPause ? c.resume : c.pause}
                  title={manualPause ? c.resume : c.pause}
                >
                  {manualPause ? "▷" : "Ⅱ"}
                  <span>{manualPause ? c.resume : c.pause}</span>
                </button>
              )}
              <button
                aria-label={locale === "en" ? "Next planet" : "سیاره بعدی"}
                onClick={() => setActive((i) => (i + 1) % planets.length)}
              >
                →
              </button>
            </div>
          </div>
          <div className="planet-info-body">
            <h2 aria-live={paused ? "polite" : "off"}>
              {locale === "en" ? planet.en : planet.fa}
            </h2>
            <p>{locale === "en" ? planet.enText : planet.faText}</p>
            <div className="planet-tags">
              {planet.tag.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <Link
              className="text-link"
              prefetch={false}
              href={`/${locale}/works?category=${planet.id}`}
            >
              {c.viewWork} <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div
            className="orbit-progress"
            aria-hidden="true"
            key={`${active}-${paused}-${noteVisible}`}
          >
            <span
              style={{ animationPlayState: paused ? "paused" : "running" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
