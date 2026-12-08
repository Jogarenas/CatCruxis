import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const chapters = [
  {
    title: "Find events by date",
    copy: "Use the week view to plan around classes, practices, and meetings.",
    image: "campus-community",
    width: 1200,
    height: 800,
    alt: "Students playing together on a grassy university lawn",
  },
  {
    title: "Event categories",
    copy: "Find talks, workshops, games, and gatherings by category.",
    image: "student-workshop",
    width: 1200,
    height: 800,
    alt: "Students talking together at a table in a lecture hall",
  },
  {
    title: "Original event listings",
    copy: "Open an event to see its time, location, organizers, and original sources.",
    image: "art",
    width: 1600,
    height: 1053,
    alt: "A painting of a group of people gathered outdoors",
  },
];

export function CampusChapters() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState<number | null>(null);

  useEffect(() => {
    const root = section.current;
    const frame = stage.current;
    if (!root || !frame || typeof window.matchMedia !== "function") return;

    const motion = window.matchMedia(
      "screen and (min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)",
    );
    let animation = 0;

    const updateChapter = () => {
      animation = 0;
      if (!motion.matches) {
        setActiveChapter(null);
        return;
      }
      const progress = -root.getBoundingClientRect().top / frame.offsetHeight;
      const index = Math.floor(progress * chapters.length);
      setActiveChapter(Math.max(0, Math.min(chapters.length - 1, index)));
    };

    const scheduleUpdate = () => {
      if (motion.matches && !animation)
        animation = window.requestAnimationFrame(updateChapter);
    };

    motion.addEventListener("change", updateChapter);
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    updateChapter();

    return () => {
      motion.removeEventListener("change", updateChapter);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("scroll", scheduleUpdate);
      window.cancelAnimationFrame(animation);
    };
  }, []);

  return (
    <section
      className="campus-chapters"
      ref={section}
      data-pinned={activeChapter !== null ? "" : undefined}
      aria-labelledby="chapters-heading"
    >
      <div className="wrap campus-chapters-grid" ref={stage}>
        <div className="campus-chapters-copy">
          <h2 id="chapters-heading">
            A guide to
            <br />
            campus life
          </h2>
          <ol className="campus-chapter-list">
            {chapters.map((chapter, index) => (
              <li
                className="campus-chapter"
                data-active={index === activeChapter ? "" : undefined}
                key={chapter.title}
              >
                <h3>{chapter.title}</h3>
                <p>
                  <span>{chapter.copy}</span>
                </p>
                <figure
                  className="campus-chapter-image"
                  aria-hidden={
                    activeChapter !== null && index !== activeChapter
                  }
                >
                  <img
                    src={`/images/${chapter.image}.jpg`}
                    srcSet={`/images/thumbnails/${chapter.image}.webp 640w, /images/${chapter.image}.jpg ${chapter.width}w`}
                    sizes="(max-width: 639px) 85vw, (max-width: 1440px) 43vw, 628px"
                    alt={chapter.alt}
                    width={chapter.width}
                    height={chapter.height}
                    loading="lazy"
                  />
                </figure>
              </li>
            ))}
          </ol>
          <Link to="/this-week" className="text-link">
            View the weekly calendar{" "}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
