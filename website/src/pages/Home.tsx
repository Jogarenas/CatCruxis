import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { CampusHero } from "../components/CampusHero";
import { CampusChapters } from "../components/CampusChapters";
import { FeaturedEvents } from "../components/FeaturedEvents";
import { EventGrid } from "../components/EventCard";
import { EventFilters } from "../components/EventFilters";
import { CategoryCard } from "../components/CategoryCard";
import { useEvents } from "../lib/EventContext";
import { emptyFilters, eventCategories, filterEvents } from "../lib/events";
import { usesPublicFeed } from "../lib/publicFeed";
import type { EventFilters as Filters } from "../data/types";
export function Home() {
  const { events } = useEvents();
  const [params, setParams] = useSearchParams();
  const filters: Filters = {
    ...emptyFilters,
    ...Object.fromEntries(
      Object.keys(emptyFilters).map((key) => [key, params.get(key) || ""]),
    ),
  };
  const [page, setPage] = useState({ filters: "", visible: 8 });
  const key = params.toString();
  const visible = page.filters === key ? page.visible : 8;
  const update = (next: Filters) => {
    setPage({ filters: "", visible: 8 });
    setParams(
      Object.fromEntries(Object.entries(next).filter(([, value]) => value)),
      { replace: true, preventScrollReset: true },
    );
  };
  const filtered = filterEvents(events, filters);
  const activeFilters = Object.values(filters).some(Boolean);
  const featured = filterEvents(
    events.filter((event) => event.featured),
    {},
  ).slice(0, 3);

  return (
    <>
      <CampusHero />
      <section className="home-pathways" aria-label="Ways to use CatCruxis">
        <nav className="wrap pathway-grid" aria-label="Campus event shortcuts">
          <Link to="/this-week">
            <span>
              <strong>Make plans for the week</strong>
              <small>See what’s on the calendar</small>
            </span>
            <ArrowUpRight size={22} aria-hidden="true" />
          </Link>
          <Link to="/categories">
            <span>
              <strong>Browse by interest</strong>
              <small>Find events by topic or activity</small>
            </span>
            <ArrowUpRight size={22} aria-hidden="true" />
          </Link>
          {!usesPublicFeed && (
            <Link to="/submit">
              <span>
                <strong>Submit an event</strong>
                <small>Share your group’s plans</small>
              </span>
              <ArrowUpRight size={22} aria-hidden="true" />
            </Link>
          )}
        </nav>
      </section>
      <FeaturedEvents events={featured} />
      <section
        className="discovery"
        id="discover"
        aria-labelledby="discover-heading"
      >
        <div className="section wrap">
          <div className="section-heading">
            <h2 id="discover-heading">Event directory</h2>
          </div>
          <EventFilters value={filters} onChange={update} events={events} />
          <div className="results-bar">
            <span aria-live="polite">
              {filtered.length} {filtered.length === 1 ? "event" : "events"}
            </span>
            {activeFilters ? (
              <button
                className="reset-button"
                onClick={() => update(emptyFilters)}
              >
                Clear filters <X size={15} />
              </button>
            ) : (
              <span className="sort-label">Soonest first</span>
            )}
          </div>
          <EventGrid events={filtered.slice(0, visible)} />
          {visible < filtered.length && (
            <div className="load-more">
              <button
                className="button outline"
                onClick={() => setPage({ filters: key, visible: visible + 8 })}
              >
                More to discover <ArrowDown size={17} />
              </button>
              <span>
                {visible} of {filtered.length} events
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="interests-band" aria-labelledby="interests-heading">
        <div className="wrap">
          <div className="section-heading">
            <h2 id="interests-heading">Events by interest</h2>
            <Link to="/categories" className="text-link">
              See all categories <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="category-grid">
            {eventCategories(events).map((category) => (
              <CategoryCard
                category={category}
                count={
                  events.filter((event) =>
                    event.categories.some((item) => item.id === category.id),
                  ).length
                }
                key={category.id}
              />
            ))}
          </div>
        </div>
      </section>

      <CampusChapters />
      {!usesPublicFeed && (
        <section className="organizer-band" aria-labelledby="organizer-heading">
          <div className="wrap organizer-content">
            <div>
              <h2 id="organizer-heading">For Davidson organizers</h2>
              <p>
                Add the details so Davidson students can find your event in the
                guide.
              </p>
              <Link to="/submit" className="button red">
                Submit event <ArrowRight size={18} />
              </Link>
            </div>
            <img
              className="organizer-photo"
              src="/images/thumbnails/culture.webp"
              alt=""
              width={640}
              height={427}
              loading="lazy"
            />
          </div>
        </section>
      )}
    </>
  );
}
