"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { pick, publicPath, type Locale } from "@/lib/content";

export type GalleryLink = {
  label: string;
  href: string;
};

export type GalleryItem = {
  id?: string;
  title: string;
  note: string;
  description?: string;
  kind: "image" | "video" | "website";
  src: string;
  liveUrl?: string;
  poster?: string;
  portrait?: boolean;
  tags?: string[];
  links?: GalleryLink[];
  mockups?: { original: string; views: { src: string; label: string }[] };
};

function timecode(value: number) {
  if (!Number.isFinite(value)) return "0:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60)
    .toString()
    .padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function PaperVideoPlayer({
  src,
  poster,
  title,
  locale,
  portrait = false,
}: {
  src: string;
  poster: string;
  title: string;
  locale: Locale;
  portrait?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastClickAt = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [pipAvailable, setPipAvailable] = useState(false);
  const [inPip, setInPip] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const clearIdleTimer = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = null;
  }, []);

  const scheduleControlsHide = useCallback(() => {
    clearIdleTimer();
    if (!playing) return;
    idleTimer.current = setTimeout(() => {
      const controls = shellRef.current?.querySelector(".paper-player-controls");
      if (controls?.contains(document.activeElement)) return;
      setControlsVisible(false);
    }, 1500);
  }, [clearIdleTimer, playing]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    scheduleControlsHide();
  }, [scheduleControlsHide]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setPipAvailable(
      Boolean(document.pictureInPictureEnabled && video.requestPictureInPicture),
    );
    const updatePip = () =>
      setInPip(document.pictureInPictureElement === video);
    const updateFullscreen = () =>
      setFullscreen(document.fullscreenElement === shellRef.current);
    video.addEventListener("enterpictureinpicture", updatePip);
    video.addEventListener("leavepictureinpicture", updatePip);
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => {
      video.removeEventListener("enterpictureinpicture", updatePip);
      video.removeEventListener("leavepictureinpicture", updatePip);
      document.removeEventListener("fullscreenchange", updateFullscreen);
    };
  }, []);

  useEffect(() => {
    if (playing) {
      scheduleControlsHide();
    } else {
      clearIdleTimer();
    }
    return clearIdleTimer;
  }, [clearIdleTimer, playing, scheduleControlsHide]);

  useEffect(
    () => () => {
      clearIdleTimer();
      if (clickTimer.current) clearTimeout(clickTimer.current);
    },
    [clearIdleTimer],
  );

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
      } catch {
        setPlaying(false);
      }
    } else {
      video.pause();
    }
  }

  function seek(value: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(value, video.duration || value));
    setCurrent(video.currentTime);
    revealControls();
  }

  function skip(seconds: number) {
    const video = videoRef.current;
    if (!video) return;
    seek(video.currentTime + seconds);
  }

  function setPlayerVolume(value: number) {
    const video = videoRef.current;
    if (!video) return;
    video.volume = value;
    video.muted = value === 0;
    setVolume(value);
    setMuted(video.muted);
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      video.muted = false;
      video.volume = volume || 0.5;
    } else {
      video.muted = true;
    }
    setMuted(video.muted);
    setVolume(video.volume);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (shellRef.current?.requestFullscreen)
        await shellRef.current.requestFullscreen();
    } catch {
      // Fullscreen may be blocked by the browser or device settings.
    }
  }

  async function toggleMiniPlayer() {
    const video = videoRef.current;
    if (!video || !pipAvailable) return;
    try {
      if (document.pictureInPictureElement === video)
        await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    } catch {
      // Picture-in-picture is controlled by browser support and permissions.
    }
  }

  function handleVideoClick(event: ReactMouseEvent<HTMLVideoElement>) {
    const now = Date.now();
    if (now - lastClickAt.current < 280) {
      if (clickTimer.current) clearTimeout(clickTimer.current);
      clickTimer.current = null;
      lastClickAt.current = 0;
      const bounds = event.currentTarget.getBoundingClientRect();
      const position = (event.clientX - bounds.left) / bounds.width;
      if (position < 0.3) skip(-10);
      else if (position > 0.7) skip(10);
      else void toggleFullscreen();
      revealControls();
      return;
    }
    lastClickAt.current = now;
    if (clickTimer.current) clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => {
      clickTimer.current = null;
      void togglePlayback();
    }, 280);
  }

  function handlePlayerKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target.closest("button, input, a")) return;
    const key = event.key.toLowerCase();
    if (key === " " || key === "k") void togglePlayback();
    else if (key === "arrowleft" || key === "j")
      skip(key === "j" ? -10 : -5);
    else if (key === "arrowright" || key === "l")
      skip(key === "l" ? 10 : 5);
    else if (key === "arrowup") handleVolumeChange(Math.min(1, volume + 0.05));
    else if (key === "arrowdown") handleVolumeChange(Math.max(0, volume - 0.05));
    else if (key === "f") void toggleFullscreen();
    else if (key === "m") toggleMute();
    else return;
    event.preventDefault();
    event.stopPropagation();
    revealControls();
  }

  function handleVolumeChange(value: number) {
    setPlayerVolume(value);
    revealControls();
  }

  function handleVideoVolumeChange(video: HTMLVideoElement) {
    setMuted(video.muted);
    setVolume(video.volume);
  }

  return (
    <div
      ref={shellRef}
      className={`paper-player ${portrait ? "is-portrait" : ""}`}
      data-playing={playing ? "true" : "false"}
      data-controls-visible={controlsVisible ? "true" : "false"}
      onPointerMove={revealControls}
      onPointerDown={revealControls}
      onFocusCapture={(event) => {
        setControlsVisible(true);
        if ((event.target as HTMLElement).closest(".paper-player-controls"))
          clearIdleTimer();
        else scheduleControlsHide();
      }}
      onBlurCapture={(event) => {
        if (
          !(event.relatedTarget as HTMLElement | null)?.closest?.(
            ".paper-player-controls",
          )
        )
          scheduleControlsHide();
      }}
      onKeyDown={handlePlayerKeyDown}
    >
      <div className="player-title-strip" aria-hidden="true">
        <span>REC / {title}</span>
        <i />
      </div>
      <video
        ref={videoRef}
        playsInline
        preload="metadata"
        src={src}
        poster={poster}
        aria-label={title}
        tabIndex={0}
        onClick={handleVideoClick}
        onPlay={() => {
          setControlsVisible(true);
          setPlaying(true);
        }}
        onPause={() => {
          setPlaying(false);
          setControlsVisible(true);
        }}
        onEnded={() => {
          setPlaying(false);
          setControlsVisible(true);
        }}
        onTimeUpdate={(event) => {
          setCurrent(event.currentTarget.currentTime);
          if (Number.isFinite(event.currentTarget.duration)) {
            setDuration(event.currentTarget.duration);
          }
        }}
        onDurationChange={(event) =>
          setDuration(
            Number.isFinite(event.currentTarget.duration)
              ? event.currentTarget.duration
              : 0,
          )
        }
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration);
          setMuted(event.currentTarget.muted);
          setVolume(event.currentTarget.volume);
        }}
        onVolumeChange={(event) =>
          handleVideoVolumeChange(event.currentTarget)
        }
      />
      {!playing && (
        <button
          type="button"
          className="paper-play"
          onClick={togglePlayback}
          aria-label={`${pick(locale, "Play", "پخش")}: ${title}`}
        >
          <span aria-hidden="true">▶</span>
          <small>{pick(locale, "press to play", "برای پخش بزنید")}</small>
        </button>
      )}
      <div className="paper-player-controls">
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={pick(
            locale,
            playing ? "Pause" : "Play",
            playing ? "مکث" : "پخش",
          )}
        >
          {playing ? "Ⅱ" : "▶"}
        </button>
        <button
          type="button"
          onClick={() => skip(-10)}
          aria-label={pick(locale, "Back 10 seconds", "۱۰ ثانیه عقب")}
          title={pick(locale, "Back 10 seconds (J)", "۱۰ ثانیه عقب (J)")}
        >
          ↶10
        </button>
        <span className="player-time" dir="ltr">
          {timecode(current)} / {timecode(duration)}
        </span>
        <input
          type="range"
          min="0"
          max={duration || 0}
          step="0.05"
          value={Math.min(current, duration || 0)}
          onChange={(event) => seek(Number(event.target.value))}
          aria-label={pick(locale, "Video position", "موقعیت ویدئو")}
          style={
            {
              "--progress": `${duration ? (current / duration) * 100 : 0}%`,
            } as React.CSSProperties
          }
        />
        <button
          type="button"
          onClick={() => skip(10)}
          aria-label={pick(locale, "Forward 10 seconds", "۱۰ ثانیه جلو")}
          title={pick(locale, "Forward 10 seconds (L)", "۱۰ ثانیه جلو (L)")}
        >
          10↷
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={pick(
            locale,
            muted ? "Unmute" : "Mute",
            muted ? "فعال کردن صدا" : "قطع صدا",
          )}
        >
          {muted ? "×♪" : "♪"}
        </button>
        <input
          className="player-volume"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={muted ? 0 : volume}
          onChange={(event) => handleVolumeChange(Number(event.target.value))}
          aria-label={pick(locale, "Volume", "بلندی صدا")}
          style={{ "--progress": `${(muted ? 0 : volume) * 100}%` } as React.CSSProperties}
        />
        {pipAvailable && (
          <button
            type="button"
            className="player-miniplayer"
            onClick={toggleMiniPlayer}
            aria-label={pick(
              locale,
              inPip ? "Exit mini player" : "Mini player",
              inPip ? "خروج از پخش کوچک" : "پخش‌کننده کوچک",
            )}
            title={pick(locale, "Mini player", "پخش‌کننده کوچک")}
          >
            ▱
          </button>
        )}
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={pick(
            locale,
            fullscreen ? "Exit fullscreen" : "Fullscreen",
            fullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه",
          )}
        >
          {fullscreen ? "⤢" : "⛶"}
        </button>
      </div>
    </div>
  );
}

export function ProjectModal({
  items,
  activeIndex,
  setActiveIndex,
  onClose,
  locale,
}: {
  items: GalleryItem[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  onClose: () => void;
  locale: Locale;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStart = useRef<number | null>(null);
  const turnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dragX, setDragX] = useState(0);
  const [turn, setTurn] = useState<"next-out" | "next-in" | "prev-out" | "prev-in" | "">("");
  const item = items[activeIndex];
  const itemKey = item.id ?? item.src;
  const [selection, setSelection] = useState({ itemKey: "", index: 0 });
  const views = item.mockups?.views;
  const mockupIndex = selection.itemKey === itemKey ? selection.index : 0;
  const chosenView = views?.[mockupIndex];
  const artworkSrc = chosenView?.src ?? item.mockups?.original ?? item.src;
  const artworkAlt = chosenView ? `${item.title} — ${chosenView.label}` : item.title;
  const rtl = locale === "fa";
  const hasMockupCollection = items.some((entry) => entry.mockups);

  const moveTo = (index: number, direction = Math.sign(index - activeIndex)) => {
    if (turn || index === activeIndex) return;
    setDragX(0);
    setSelection({ itemKey: "", index: 0 });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setActiveIndex(index);
      return;
    }
    const way = (rtl ? -direction : direction) > 0 ? "next" : "prev";
    setTurn(`${way}-out`);
    turnTimer.current = setTimeout(() => {
      setActiveIndex(index);
      setTurn(`${way}-in`);
      turnTimer.current = setTimeout(() => setTurn(""), 260);
    }, 210);
  };

  const move = (direction: number) => {
    moveTo((activeIndex + direction + items.length) % items.length, direction);
  };

  const selectMockup = (index: number) => setSelection({ itemKey, index });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
      if (turnTimer.current) clearTimeout(turnTimer.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        target.closest(
          "button, input, textarea, select, a, [contenteditable='true'], .paper-player",
        )
      ) {
        if (event.key === "Escape") onClose();
        return;
      }
      if (event.key === "ArrowLeft") move(locale === "fa" ? 1 : -1);
      if (event.key === "ArrowRight") move(locale === "fa" ? -1 : 1);
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (
      (event.target as HTMLElement).closest(
        "button, input, a, .paper-player, .site-preview-shell",
      )
    )
      return;
    dragStart.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function updateDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    setDragX(event.clientX - dragStart.current);
  }

  function finishDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    const delta = event.clientX - dragStart.current;
    setDragX(0);
    if (event.type !== "pointercancel" && Math.abs(delta) > 70) {
      move((delta < 0 ? 1 : -1) * (rtl ? -1 : 1));
    }
    dragStart.current = null;
  }

  return (
    <dialog
      ref={dialogRef}
      className={`project-modal${hasMockupCollection ? " project-modal-artwork" : ""}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-label={item.title}
    >
      <div className="project-modal-paper">
        <header className="project-modal-header">
          <p>
            {pick(locale, "WORK FOLIO", "دفتر ورق‌زدنی")} ·{" "}
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(items.length).padStart(2, "0")}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label={pick(locale, "Close", "بستن")}
          >
            ×
          </button>
        </header>

        <div className="project-modal-visual">
        <div className="project-modal-stage-wrap" data-turn={turn}>
        <div
          className="project-modal-stage"
          onPointerDown={startDrag}
          onPointerMove={updateDrag}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          style={{
            transform: `translateX(${dragX}px) rotate(${dragX / 300}deg)`,
          }}
        >
          {item.kind === "video" ? (
            <PaperVideoPlayer
              key={`${activeIndex}-${item.src}`}
              src={item.src}
              poster={item.poster || ""}
              title={item.title}
              locale={locale}
              portrait={item.portrait}
            />
          ) : item.kind === "website" && item.liveUrl ? (
            <div className="site-preview-shell">
              <div className="site-preview-bar" aria-hidden="true">
                <span /><span /><span />
                <strong>{new URL(item.liveUrl).hostname}</strong>
              </div>
              <iframe
                key={`${activeIndex}-${item.liveUrl}`}
                src={item.liveUrl}
                title={`${item.title} — ${pick(locale, "live website", "وب‌سایت زنده")}`}
                loading="lazy"
                sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts"
              />
            </div>
          ) : (
            <img src={artworkSrc} alt={artworkAlt} draggable={false} />
          )}
          {!hasMockupCollection && <span className="drag-note" aria-hidden="true">
            ↔ {pick(locale, "drag to leaf through", "برای ورق‌زدن بکشید")}
          </span>}
        </div>
        </div>
        {views && (
          <nav className="mockup-nav" aria-label={pick(locale, "Views of this artwork", "نماهای این اثر")}>
            <div className="mockup-options">
              {views.map((view, index) => (
                <button
                  key={view.src}
                  type="button"
                  aria-pressed={mockupIndex === index}
                  aria-label={view.label}
                  title={view.label}
                  onClick={() => selectMockup(index)}
                >
                  <img src={view.src} alt="" width="96" height="72" loading="lazy" />
                </button>
              ))}
              <button type="button" aria-pressed={mockupIndex === views.length} onClick={() => selectMockup(views.length)}>
                {pick(locale, "Original", "اثر اصلی")}
              </button>
            </div>
            <p className="mockup-caption" aria-live="polite">
              {chosenView?.label ?? pick(locale, "Original artwork", "اثر اصلی")}
            </p>
          </nav>
        )}
        </div>

        <div className="project-modal-copy">
          <div>
            <p className="project-modal-note">{item.note}</p>
            <h2>{item.title}</h2>
            {item.description && <p>{item.description}</p>}
            {item.tags && (
              <div className="tech-chips">
                {item.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            )}
            {item.links && (
              <div className="project-links">
                {item.links.map((link) => (
                  <a
                    className="text-link"
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    key={link.href}
                  >
                    {link.label} ↗
                  </a>
                ))}
              </div>
            )}
          </div>
          <nav
            className="project-modal-nav"
            dir={rtl && hasMockupCollection ? "rtl" : "ltr"}
            aria-label={pick(
              locale,
              "Project navigation",
              "جابه‌جایی بین پروژه‌ها",
            )}
          >
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label={pick(locale, "Previous project", "پروژه قبلی")}
            >
              {rtl && hasMockupCollection ? "→" : "←"} <span>{hasMockupCollection ? pick(locale, "Previous project", "پروژه قبلی") : pick(locale, "previous", "قبلی")}</span>
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label={pick(locale, "Next project", "پروژه بعدی")}
            >
              <span>{hasMockupCollection ? pick(locale, "Next project", "پروژه بعدی") : pick(locale, "next", "بعدی")}</span> {rtl && hasMockupCollection ? "←" : "→"}
            </button>
          </nav>
        </div>

        {hasMockupCollection ? (
          <label className="artwork-jump">
            <span>{pick(locale, "Jump to a project", "انتخاب پروژه")}</span>
            <select value={activeIndex} onChange={(event) => moveTo(Number(event.currentTarget.value))} disabled={!!turn}>
              {items.map((entry, index) => (
                <option key={entry.id ?? entry.src} value={index}>{entry.title}</option>
              ))}
            </select>
          </label>
        ) : <div
          className="project-pagination"
          aria-label={pick(locale, "Choose a project", "انتخاب پروژه")}
        >
          {items.map((entry, index) => (
            <button
              type="button"
              key={`${entry.title}-${index}`}
              className={index === activeIndex ? "is-active" : ""}
              onClick={() => moveTo(index)}
              aria-label={`${index + 1}: ${entry.title}`}
              aria-current={index === activeIndex ? "true" : undefined}
            />
          ))}
        </div>}
      </div>
    </dialog>
  );
}

export function imageGalleryItem(
  file: string,
  title: string,
  note: string,
): GalleryItem {
  return {
    kind: "image",
    src: publicPath(`/media/${file}.webp`),
    title,
    note,
  };
}
