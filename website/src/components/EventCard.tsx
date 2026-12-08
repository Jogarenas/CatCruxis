import { ArrowUpRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { CampusEvent } from "../data/types";
import { datePart, eventDate, eventTime } from "../lib/format";
export function EventCard({
  event,
  headingLevel = "h3",
}: {
  event: CampusEvent;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <Link to={`/events/${event.id}`} className="event-card">
      <div className="card-image">
        <img src={event.thumbnail ?? event.image} alt="" loading="lazy" />
        <span className="date-square" aria-hidden="true">
          <span>{datePart(event.startDateTime, "month")}</span>
          <strong>{datePart(event.startDateTime, "day")}</strong>
        </span>
        <span className="image-arrow" aria-hidden="true">
          <ArrowUpRight size={21} />
        </span>
      </div>
      <div className="card-copy">
        <div className="eyebrow card-category">
          {event.categories.map((c) => c.name).join(" / ")}
        </div>
        <Heading>{event.title}</Heading>
        <p className="card-time">
          {eventDate(event.startDateTime)} <span>·</span>{" "}
          {eventTime(event.startDateTime)}
        </p>
        <p className="card-location">
          <MapPin size={13} />
          {event.location.name}
        </p>
        <div className="card-bottom">
          <span>{event.organizers.map((o) => o.name).join(" + ")}</span>
          <span className="card-source">
            {event.sources.map((s) => s.name).join(" + ")}
          </span>
        </div>
      </div>
    </Link>
  );
}
export function EventGrid({
  events,
  headingLevel = "h3",
}: {
  events: CampusEvent[];
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  if (!events.length)
    return (
      <div className="empty-state">
        <Heading>No events found</Heading>
        <p>Try a different search or clear your filters.</p>
      </div>
    );
  return (
    <div className="event-grid">
      {events.map((event) => (
        <EventCard event={event} headingLevel={headingLevel} key={event.id} />
      ))}
    </div>
  );
}
