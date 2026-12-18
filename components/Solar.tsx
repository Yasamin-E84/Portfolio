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
import {
  makeChart,
  placeNote,
  leader,
  mobileLeader,
  type Placement,
  captions,
  sunLayout,
  type SolarFrame,
} from "./solar-layout";
const descriptions = {
  frontend: [
    "Responsive React interfaces in English and Persian.",
    "رابط‌های واکنش‌گرا با ری‌اکت، به فارسی و انگلیسی.",
  ],
  backend: [
    "APIs and form validation for real projects.",
    "ساخت API و اعتبارسنجی فرم‌ها در پروژه‌های وب.",
  ],
  database: [
    "Data models for menus, orders and messages.",
    "طراحی داده‌های منو، سفارش و پیام‌ها.",
  ],
  visual: [
    "Vector illustrations, posters and print layouts.",
    "تصویرسازی برداری و طراحی پوستر و اقلام چاپی.",
  ],
  logo: [
    "Monograms and marks for beauty brands.",
    "طراحی مونوگرام و نشان برای برندهای زیبایی.",
  ],
  motion: [
    "Product and logo animation in After Effects.",
    "انیمیشن محصول و لوگو با افترافکت.",
  ],
  editing: [
    "Short films, social clips and fan edits.",
    "تدوین ویدئوهای کوتاه، محتوای شبکه‌های اجتماعی و فن‌ادیت.",
  ],
  "3d": [
    "Still renders and animated logos for YS and Brew Hub.",
    "رندر و انیمیشن لوگو برای YS و برو هاب.",
  ],
};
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
  const route = useRef<number | undefined>(undefined);
  const lineRef = useRef<SVGPathElement>(null);
  const paper = useRef({ width: 0, height: 0 });
  const compact = useRef<{ width: number; height: number } | undefined>(
    undefined,
  );
  const placement = useRef<Placement | undefined>(undefined);
  const selection = useRef(active);
  const sizes = useRef<{ width: number; height: number }[]>([]);
  const sides = useRef<number[]>([]);
  const lastFrame = useRef<SolarFrame | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const orbitRefs = useRef<(SVGPathElement | null)[]>([]);
  const orbitsSvgRef = useRef<SVGSVGElement>(null);
  const dimensions = useRef({ width: 0, height: 0 });
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // One animation clock drives spheres, hit targets, labels, and the orbit drawings.
  const onFrame = useCallback((frame: SolarFrame) => {
    const { points, width, height } = frame;
    lastFrame.current = frame;
    const resized =
      dimensions.current.width !== width ||
      dimensions.current.height !== height;
    if (resized) {
      placement.current = undefined;
      route.current = undefined;
      compact.current = undefined;
      dimensions.current = { width, height };
      const chart = makeChart(width, height);
      const sun = sunLayout(width, height);
      const disk = stageRef.current?.querySelector<HTMLElement>(".sun-study");
      if (disk) {
        disk.style.width = sun.radius * 2 + "px";
        disk.style.height = sun.radius * 2 + "px";
        disk.style.left = sun.x + "px";
        disk.style.top = sun.y + "px";
      }
      orbitsSvgRef.current?.setAttribute("viewBox", `0 0 ${width} ${height}`);

      orbitRefs.current.forEach((path, index) =>
        path?.setAttribute("transform", chart.path(index)),
      );
    }
    const card = noteRef.current;
    const mobile = width <= 900;
    if (card && paper.current.width && mobile) {
      card.style.removeProperty("transform");
      card.classList.remove("is-compact");
      card.parentElement?.classList.remove("docked");
      placement.current = undefined;
      compact.current = undefined;
    } else if (card && paper.current.width) {
      const active = selection.current;
      if (placement.current?.index !== active) compact.current = undefined;
      const p = points[active];
      let note = placeNote(
        frame,
        active,
        compact.current ?? paper.current,
        placement.current,
      );
      // Only fold a note when its full description would put it across the chart.
      const fold =
        !!compact.current ||
        !note ||
        Math.hypot(
          Math.max(0, Math.abs(note.x - p.x) - note.w),
          Math.max(0, Math.abs(note.y - p.y) - note.h),
        ) >
          p.radius + 105;
      card.classList.toggle("is-compact", fold);
      if (fold && !compact.current) {
        compact.current = {
          width: card.offsetWidth,
          height: card.offsetHeight,
        };
        note = placeNote(frame, active, compact.current, placement.current);
      }
      placement.current = note;
      const left = note
        ? note.x - note.w
        : (width - (compact.current ?? paper.current).width) / 2;
      const top = note ? note.y - note.h : height + 18;
      card.style.transform =
        "translate3d(" + left + "px," + top + "px,0) rotate(-.8deg)";
      card.parentElement?.classList.toggle("docked", !note);
      lineRef.current?.setAttribute(
        "d",
        note ? leader(points[selection.current], note) : "",
      );
    } else {
      card?.parentElement?.classList.remove("docked");
      placement.current = undefined;
      lineRef.current?.removeAttribute("d");
    }
    const arrow =
      mobile && paper.current.width
        ? mobileLeader(
            frame,
            selection.current,
            paper.current.width,
            route.current,
          )
        : undefined;
    if (arrow) {
      route.current = arrow.route;
      lineRef.current?.setAttribute("d", arrow.path);
    }
    const positions =
      sizes.current.length === points.length
        ? captions(
            frame,
            sizes.current,
            selection.current,
            sides.current,
            placement.current,
            arrow?.curve,
          )
        : [];
    sides.current = positions.map((item) => item.side);
    points.forEach((point, index) => {
      const button = buttonRefs.current[index];
      if (button) {
        button.style.setProperty("--diameter", point.radius * 2 + "px");
        const label = button.lastElementChild as HTMLElement;
        const pos = positions[index];
        if (pos && label) {
          label.style.transform = `translate(-50%, -50%) translate(${pos.x}px,${pos.y}px)`;
          label.style.opacity = pos.side === -1 ? "0" : "1";
          label.style.pointerEvents = pos.side === -1 ? "none" : "auto";
        }
        button.style.transform = `translate3d(${point.x}px,${point.y}px,0) translate(-50%,-50%)`;
      }
    });
  }, []);
  const pauseRef = useRef(false);
  useEffect(() => {
    const stage = stageRef.current;
    if (!fallback || !stage) return;
    void import("./planet-ink").then(({ drawStill }) => {
      const disk = stage.querySelector<HTMLCanvasElement>(".sun-study canvas");
      if (disk) drawStill(disk, "#e7a443", 31, "Sun");
      stage
        .querySelectorAll<HTMLCanvasElement>(".fallback-sphere canvas")
        .forEach((el, index) => {
          const { world, color } = planets[index];
          drawStill(el, color, index + 1, world);
        });
    });
    let width = 0,
      height = 0,
      chart: ReturnType<typeof makeChart>,
      elapsed = 0,
      last = 0,
      frame = 0,
      visible = true;
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    visibility.observe(stage);
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (!width || !height || time - last < 32) return;
      if (!visible || document.hidden || pauseRef.current) {
        last = time;
        return;
      }
      elapsed += Math.min(90, time - last);
      last = time;
      onFrame({ width, height, points: chart.points(elapsed, reduced) });
    };
    const observer = new ResizeObserver(() => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      chart = makeChart(width, height);
      dimensions.current.width = 0;
      onFrame({ width, height, points: chart.points(elapsed, reduced) });
    });
    observer.observe(stage);
    if (!reduced) frame = requestAnimationFrame(draw);
    return () => {
      observer.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [fallback, onFrame, reduced]);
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
  const paused = manualPause || focus || reduced;
  useLayoutEffect(() => {
    pauseRef.current = paused;
    if (selection.current !== active) route.current = undefined;
    selection.current = active;
    const labels = buttonRefs.current.map((b) =>
      b!.querySelector<HTMLElement>(".planet-label")!,
    );
    const note = noteRef.current;
    note?.classList.remove("is-compact");
    compact.current = undefined;
    const measure = () => {
      if (!note?.classList.contains("is-compact"))
        paper.current = {
          width: note?.offsetWidth || 0,
          height: note?.offsetHeight || 0,
        };
      sizes.current = labels.map((l) => ({
        width: l.offsetWidth,
        height: l.offsetHeight,
      }));
      if (lastFrame.current) onFrame(lastFrame.current);
    };
    measure();
    const observer = new ResizeObserver(measure);
    labels.forEach((label) => observer.observe(label));
    if (note) observer.observe(note);
    return () => observer.disconnect();
  }, [active, paused, onFrame, noteVisible, privacyOpen]);
  const tourPaused = paused || hover || privacyOpen;
  useEffect(() => {
    if (!noteVisible || tourPaused) return;
    const interval = setInterval(() => {
      if (!document.hidden) setActive((i) => (i + 1) % planets.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [noteVisible, tourPaused, active]);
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
              d="M1 0 A1 1 0 1 0 -1 0 A1 1 0 1 0 1 0Z"
              vectorEffect="non-scaling-stroke"
              ref={(node) => {
                orbitRefs.current[i] = node;
              }}
              className={active === i ? "active-orbit" : ""}
            />
          ))}
        </svg>
        {ready && <SkyDetails paused={paused} />}
        <svg className="planet-connector" aria-hidden="true">
          <path ref={lineRef} />
        </svg>
        <div className="sun-study" aria-hidden="true">
          {fallback && <canvas width={240} height={240} />}
        </div>
        {!fallback && (
          <Canvas
            active={active}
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
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" && (e.movementX || e.movementY)) {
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
                if (e.pointerType === "touch") setActive(i);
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
                buttonRefs.current[
                  (i + delta + planets.length) % planets.length
                ]?.focus({ preventScroll: true });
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
            <p>{locale === "en" ? planet.world : planet.worldFa}</p>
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
            <p>{descriptions[planet.id][locale === "en" ? 0 : 1]}</p>
            <Link
              className="text-link"
              prefetch={false}
              href={`/${locale}/works?category=${planet.id}`}
            >
              <span className="full-link">{c.viewWork}</span>
              <span className="short-link">
                {locale === "en" ? planet.en : planet.fa}
              </span>{" "}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div
            className="orbit-progress"
            aria-hidden="true"
            key={`${active}-${paused}-${noteVisible}`}
          >
            <span
              style={{ animationPlayState: tourPaused ? "paused" : "running" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
