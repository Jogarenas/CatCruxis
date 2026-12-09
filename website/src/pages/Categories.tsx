import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useEvents } from "../lib/EventContext";
import { eventCategories, filterEvents } from "../lib/events";
import { CategoryCard } from "../components/CategoryCard";
import { EventGrid } from "../components/EventCard";
export function Categories() {
  const { category } = useParams();
  const { events } = useEvents();
  const categories = eventCategories(events);
  const current = categories.find((c) => c.slug === category);
  if (category && !current)
    return (
      <section className="section empty-state">
        <h1>Interest not found.</h1>
        <Link to="/categories" className="text-link">
          Explore all interests <ArrowLeft size={17} />
        </Link>
      </section>
    );
  return (
    <section className="section categories-page">
      <div className="page-intro">
        {current && (
          <Link to="/categories" className="text-link">
            <ArrowLeft size={17} />
            All interests
          </Link>
        )}
        <h1>{current ? current.name : "Event categories"}</h1>
        {!current && <p>Browse Davidson events by subject or activity.</p>}
      </div>
      {current ? (
        <EventGrid
          events={filterEvents(events, { category })}
          headingLevel="h2"
        />
      ) : (
        <div className="category-grid full-category-grid">
          {categories.map((c) => (
            <CategoryCard
              key={c.id}
              category={c}
              headingLevel="h2"
              count={
                events.filter((e) =>
                  e.categories.some((cat) => cat.id === c.id),
                ).length
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
