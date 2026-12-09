import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useEvents } from "../lib/EventContext";
import { filterEvents, weekDates } from "../lib/events";
import { campusDay, datePart, eventDate, eventTime } from "../lib/format";
import { usesPublicFeed } from "../lib/publicFeed";
export function ThisWeek() {
  const { events } = useEvents();
  const week = filterEvents(events, { date: "week" });
  return (
    <section className="section week-page">
      <div className="page-intro">
        <h1>This week at Davidson</h1>
        {!usesPublicFeed && <p>Prototype calendar · October 12–18, 2026</p>}
      </div>
      <div className="week-list">
        {weekDates().map((date) => {
          const noon = date + "T12:00:00Z";
          const daily = week.filter((e) => campusDay(e.startDateTime) === date);
          return (
            <section className="week-day" key={date}>
              <div className="week-day-label">
                <span>{datePart(noon, "month")}</span>
                <strong>{datePart(noon, "day")}</strong>
                <h2>{eventDate(noon, true).split(",")[0]}</h2>
              </div>
              <div className="week-day-events">
                {daily.length ? (
                  daily.map((e) => (
                    <Link
                      to={`/events/${e.id}`}
                      className="week-event"
                      key={e.id}
                    >
                      <img src={e.thumbnail ?? e.image} alt="" loading="lazy" />
                      <div>
                        <span className="eyebrow red-text">
                          {e.categories.map((c) => c.name).join(" / ")}
                        </span>
                        <h3>{e.title}</h3>
                        <p>
                          {e.location.name} ·{" "}
                          {e.organizers.map((o) => o.name).join(" + ")}
                        </p>
                      </div>
                      <span className="week-time">
                        {eventTime(e.startDateTime)}
                      </span>
                      <ArrowUpRight size={23} />
                    </Link>
                  ))
                ) : (
                  <p className="muted">
                    No events listed.{" "}
                    {!usesPublicFeed && (
                      <Link to="/submit">Submit an event.</Link>
                    )}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
