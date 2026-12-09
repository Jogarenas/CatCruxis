import { mockEvents, DEMO_WEEK } from "../data/events";
import { campusDay } from "./format";
import { categories as demoCategories } from "../data/categories";
import { sources as demoSources } from "../data/sources";
import {
  getPublishedEvent,
  getPublishedEvents,
  usesPublicFeed,
} from "./publicFeed";
import type { CampusEvent, EventFilters } from "../data/types";
export const emptyFilters: EventFilters = {
  search: "",
  date: "",
  category: "",
  organizer: "",
  location: "",
  source: "",
  status: "",
};
export function weekDates(today = new Date()): string[] {
  const date = new Date(
    (usesPublicFeed ? campusDay(today.toISOString()) : DEMO_WEEK) +
      "T12:00:00Z",
  );
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) =>
    new Date(date.getTime() + i * 86_400_000).toISOString().slice(0, 10),
  );
}

export function eventCategories(events: CampusEvent[]) {
  if (!usesPublicFeed) return demoCategories;
  return [
    ...new Map(
      events.flatMap((e) => e.categories).map((c) => [c.id, c]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));
}

export function eventSources(events: CampusEvent[]) {
  if (!usesPublicFeed) return demoSources;
  return [
    ...new Map(
      events.flatMap((e) => e.sources).map((source) => [source.id, source]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));
}

export function filterEvents(
  events: CampusEvent[],
  filters: Partial<EventFilters>,
): CampusEvent[] {
  const query = filters.search?.trim().toLocaleLowerCase() || "";
  const week = filters.date === "week" ? weekDates() : [];
  return events
    .filter((event) => {
      const text = [
        event.title,
        event.description,
        event.location.name,
        ...event.organizers.map((o) => o.name),
        ...event.categories.map((c) => c.name),
      ]
        .join(" ")
        .toLocaleLowerCase();
      const day = campusDay(event.startDateTime);
      return (
        (!query || text.includes(query)) &&
        (!filters.category ||
          event.categories.some((c) => c.slug === filters.category)) &&
        (!filters.organizer ||
          event.organizers.some((o) => String(o.id) === filters.organizer)) &&
        (!filters.source ||
          event.sources.some((s) => String(s.id) === filters.source)) &&
        (!filters.location || event.location.name === filters.location) &&
        (!filters.status || event.officialStatus === filters.status) &&
        (!filters.date ||
          (filters.date === "week" ? week.includes(day) : day === filters.date))
      );
    })
    .sort((a, b) => Date.parse(a.startDateTime) - Date.parse(b.startDateTime));
}
// Fixture data supports the standalone prototype.
const sessionEvents: CampusEvent[] = [...mockEvents];
export async function getEvents(): Promise<CampusEvent[]> {
  if (!usesPublicFeed) return [...sessionEvents];
  const [monday] = weekDates();
  const end = new Date(monday + "T12:00:00Z");
  end.setUTCDate(end.getUTCDate() + 90);
  // 05:00 UTC falls on that Davidson date before any DST transition.
  const midnight = (day: string) => {
    const sample = new Date(day + "T05:00:00Z");
    const hour = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hour: "numeric",
      hourCycle: "h23",
    }).format(sample);
    sample.setUTCHours(5 - Number(hour));
    return sample.toISOString();
  };
  const events = await getPublishedEvents(
    midnight(monday),
    midnight(end.toISOString().slice(0, 10)),
  );
  return events.sort(
    (a, b) => Date.parse(a.startDateTime) - Date.parse(b.startDateTime),
  );
}
export async function getEventById(
  id: string | number,
): Promise<CampusEvent | undefined> {
  if (usesPublicFeed) return getPublishedEvent(String(id));
  return sessionEvents.find(
    (e) => String(e.id) === String(id) || e.slug === id,
  );
}
export async function getFeaturedEvents(): Promise<CampusEvent[]> {
  return (await getEvents()).filter((e) => e.featured);
}
export async function getEventsByCategory(
  category: string,
): Promise<CampusEvent[]> {
  return filterEvents(await getEvents(), { category });
}
export async function searchEvents(search: string): Promise<CampusEvent[]> {
  return filterEvents(sessionEvents, { search });
}
export async function addEvent(
  event: Omit<CampusEvent, "id">,
): Promise<CampusEvent> {
  if (usesPublicFeed)
    throw new Error("Event submissions are unavailable on the public feed.");
  const created = {
    ...event,
    id: Math.max(...sessionEvents.map((e) => e.id)) + 1,
  };
  sessionEvents.push(created);
  return created;
}
