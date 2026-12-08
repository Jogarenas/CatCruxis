import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { CampusEvent } from "../data/types";
import { eventDate, eventTime } from "../lib/format";

export function FeaturedEvents({ events }: { events: CampusEvent[] }) {
  if (!events.length) return null;

  return (
    <section className="home-featured" aria-labelledby="featured-heading">
      <div className="wrap">
        <div className="section-heading">
          <h2 id="featured-heading">Featured events</h2>
          <Link to="/this-week" className="text-link">
            View the weekly calendar{" "}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="featured-layout">
          {events.map((event) => (
            <Link
              className="featured-event"
              key={event.id}
              to={`/events/${event.id}`}
            >
              <div className="featured-image">
                <img
                  src={event.thumbnail ?? event.image}
                  alt=""
                  loading="lazy"
                />
              </div>
              <div className="featured-copy">
                <time dateTime={event.startDateTime}>
                  {eventDate(event.startDateTime)} ·{" "}
                  {eventTime(event.startDateTime)}
                </time>
                <h3>{event.title}</h3>
                <p>{event.location.name}</p>
              </div>
              <ArrowUpRight
                className="featured-arrow"
                size={21}
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
