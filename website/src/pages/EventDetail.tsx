import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarPlus,
  Check,
  Clock,
  MapPin,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useEvents } from "../lib/EventContext";
import { downloadCalendar, eventDate, eventTime } from "../lib/format";
import { EventGrid } from "../components/EventCard";
import type { CampusEvent } from "../data/types";
import { getEventById } from "../lib/events";
import { usesPublicFeed } from "../lib/publicFeed";
export function EventDetail() {
  const { id } = useParams();
  const { events } = useEvents();
  const [added, setAdded] = useState(false);
  useEffect(() => {
    setAdded(false);
  }, [id]);
  const listedEvent = events.find((e) => String(e.id) === id || e.slug === id);
  const [detail, setDetail] = useState<{
    id: string;
    event?: CampusEvent;
    failed?: true;
  }>();
  useEffect(() => {
    if (!usesPublicFeed || !id || listedEvent) return;
    let active = true;
    getEventById(id)
      .then((event) => {
        if (active) setDetail({ id, event });
      })
      .catch(() => {
        if (active) setDetail({ id, failed: true });
      });
    return () => {
      active = false;
    };
  }, [id, listedEvent]);
  if (usesPublicFeed && !listedEvent && id && detail?.id !== id)
    return (
      <p className="section loading-state" role="status">
        Loading event…
      </p>
    );
  if (!listedEvent && detail?.id === id && detail?.failed)
    return (
      <p className="section empty-state" role="alert">
        This event couldn’t load. Please try again.
      </p>
    );
  const event = listedEvent ?? (detail?.id === id ? detail?.event : undefined);
  if (!event)
    return (
      <section className="section empty-state">
        <h1>That event isn’t here.</h1>
        <p>There’s still plenty happening around campus.</p>
        <Link className="button red" to="/">
          Back to discovery <ArrowLeft size={17} />
        </Link>
      </section>
    );
  const related = events
    .filter(
      (e) =>
        e.id !== event.id &&
        e.categories.some((c) =>
          event.categories.some((cat) => cat.id === c.id),
        ),
    )
    .slice(0, 4);
  return (
    <article className="detail-page">
      <div className="detail-heading">
        <Link className="text-link" to="/#discover">
          <ArrowLeft size={17} />
          Back to discovery
        </Link>
        <div className="detail-topline">
          <span className="eyebrow red-text">
            {event.categories.map((c) => c.name).join(" / ")}
          </span>
          <span className="eyebrow">
            {event.officialStatus === "official"
              ? "Official campus event"
              : event.published
                ? "Student-organized event"
                : "Student submitted"}
          </span>
        </div>
        <h1>{event.title}</h1>
        <p>{event.shortDescription}</p>
      </div>
      <div className="detail-image">
        <img src={event.image} alt={event.imageAlt} />
      </div>
      <div className="detail-body">
        <div className="detail-description">
          {event.description && <h2>About the event</h2>}
          {event.description &&
            event.description.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
          <div className="detail-organizers">
            <span className="eyebrow">Organizers</span>
            {event.organizers.map((o) => (
              <Link to={`/?organizer=${o.id}#discover`} key={o.id}>
                {o.name}
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </div>
        </div>
        <aside className="event-info">
          <div className="info-row">
            <CalendarPlus size={21} />
            <div>
              <span>Date</span>
              <strong>{eventDate(event.startDateTime, true)}</strong>
              <small>Davidson campus time</small>
            </div>
          </div>
          <div className="info-row">
            <Clock size={21} />
            <div>
              <span>Time</span>
              <strong>
                {eventTime(event.startDateTime)}
                {event.endDateTime && ` – ${eventTime(event.endDateTime)}`}
              </strong>
              <small>Eastern Time</small>
            </div>
          </div>
          <div className="info-row">
            <MapPin size={21} />
            <div>
              <span>Location</span>
              <strong>{event.location.name}</strong>
              {event.location.room && <small>{event.location.room}</small>}
            </div>
          </div>
          <button
            className="button red"
            onClick={() => {
              downloadCalendar(event);
              setAdded(true);
            }}
          >
            {added ? (
              <>
                <Check size={18} />
                Calendar file downloaded
              </>
            ) : (
              <>
                <CalendarPlus size={18} />
                Add to Calendar
              </>
            )}
          </button>
          <p role="status" className="calendar-note">
            {added
              ? "Open the .ics file in your calendar app to add this event."
              : event.published
                ? ""
                : "A fictional event for the prototype."}
          </p>
          {event.sources.length > 0 && (
            <div className="found-on">
              <span className="eyebrow">Found on</span>
              {event.sources.map((s) => (
                <div key={s.id}>
                  <span>{s.name}</span>
                  {s.url && (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`View original listing on ${s.name}`}
                    >
                      <ArrowUpRight size={17} />
                    </a>
                  )}
                </div>
              ))}
              {event.sources.find((s) => s.url) && (
                <a
                  className="text-link"
                  target="_blank"
                  rel="noreferrer"
                  href={event.sources.find((s) => s.url)?.url}
                >
                  View Original Event <ArrowUpRight size={16} />
                </a>
              )}
              {!event.published && (
                <small>Original links use placeholder URLs in this demo.</small>
              )}
            </div>
          )}
        </aside>
      </div>
      <section className="section related-section">
        <div className="section-heading">
          <div>
            <h2>Related events</h2>
          </div>
        </div>
        <EventGrid events={related} />
      </section>
    </article>
  );
}
