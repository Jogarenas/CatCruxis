import { useEffect, useRef } from "react";
import { ArrowDown } from "lucide-react";

// Short keyframe intervals keep the scroll versions of ChambersCloseUpVid.mp4 responsive.
const chambersWide = "/images/chambers-scroll-wide.mp4";
const chambersPortrait = "/images/chambers-scroll-portrait.mp4";
const chambersPoster = "/images/chambers-opening.jpg";
const chambersPortraitPoster = "/images/chambers-opening-portrait.jpg";
const portraitLayout = "(max-width: 639px) and (orientation: portrait)";

export function CampusHero() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const root = section.current;
    const frame = stage.current;
    const video = film.current;
    if (!root || !frame || !video || typeof window.matchMedia !== "function")
      return;

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const portraitPreference = window.matchMedia(portraitLayout);
    let animation = 0;

    const syncFilm = () => {
      animation = 0;
      if (!root.hasAttribute("data-scrub")) return;

      const bounds = root.getBoundingClientRect();
      const frameBounds = frame.getBoundingClientRect();
      const travel = bounds.height - frameBounds.height;
      if (travel <= 0) return;

      // Finish just before the sticky frame releases into the event guide.
      const progress = Math.min(
        1,
        Math.max(0, (frameBounds.top - bounds.top) / (travel * 0.94)),
      );
      root.style.setProperty("--film-progress", String(progress));

      if (video.seeking || !Number.isFinite(video.duration)) return;
      const time = progress * Math.max(0, video.duration - 1 / 30);
      if (Math.abs(video.currentTime - time) >= 1 / 60)
        video.currentTime = time;
    };

    function scheduleSync() {
      if (!animation) animation = window.requestAnimationFrame(syncFilm);
    }

    const showFilm = () => {
      root.setAttribute("data-film-ready", "");
      scheduleSync();
    };

    const showPoster = () => {
      root.removeAttribute("data-film-ready");
      root.removeAttribute("data-scrub");
    };

    const updateFilm = () => {
      if (motionPreference.matches) {
        showPoster();
        if (video.hasAttribute("src")) {
          video.removeAttribute("src");
          video.load();
        }
      } else {
        const source = portraitPreference.matches
          ? chambersPortrait
          : chambersWide;
        if (video.getAttribute("src") === source) return;

        root.removeAttribute("data-film-ready");
        root.setAttribute("data-scrub", "");
        video.poster = portraitPreference.matches
          ? chambersPortraitPoster
          : chambersPoster;
        video.src = source;
        scheduleSync();
      }
    };

    video.addEventListener("loadeddata", showFilm);
    video.addEventListener("loadedmetadata", scheduleSync);
    video.addEventListener("seeked", scheduleSync);
    video.addEventListener("error", showPoster);
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync);
    motionPreference.addEventListener("change", updateFilm);
    portraitPreference.addEventListener("change", updateFilm);
    updateFilm();

    return () => {
      window.cancelAnimationFrame(animation);
      motionPreference.removeEventListener("change", updateFilm);
      portraitPreference.removeEventListener("change", updateFilm);
      window.removeEventListener("resize", scheduleSync);
      window.removeEventListener("scroll", scheduleSync);
      video.removeEventListener("error", showPoster);
      video.removeEventListener("seeked", scheduleSync);
      video.removeEventListener("loadedmetadata", scheduleSync);
      video.removeEventListener("loadeddata", showFilm);
    };
  }, []);

  return (
    <section
      ref={section}
      className="campus-hero"
      aria-labelledby="campus-heading"
    >
      <div className="campus-film" ref={stage}>
        <div className="campus-film-media" aria-hidden="true">
          <picture>
            <source media={portraitLayout} srcSet={chambersPortraitPoster} />
            <img
              src={chambersPoster}
              alt=""
              width={1440}
              height={810}
              fetchPriority="high"
            />
          </picture>
          <video ref={film} muted playsInline preload="auto" />
        </div>
        <div className="campus-film-content wrap">
          <div className="campus-film-copy">
            <h1 id="campus-heading">
              Where Cats <span>Come Together</span>
            </h1>
            <p>The Davidson College events guide.</p>
          </div>
          <div className="campus-film-actions">
            <a href="#discover" className="button campus-film-link">
              Explore campus events <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
        <span className="campus-film-progress" aria-hidden="true" />
      </div>
    </section>
  );
}
