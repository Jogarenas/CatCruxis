/// <reference types="vite/client" />

import type { CampusEvent, Category, Organizer } from "../data/types";

const apiUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
export const usesPublicFeed = Boolean(apiUrl || key);

interface FeedEvent {
  id: number;
  title: string;
  start_at: string;
  end_at: string | null;
  official_status: "official" | "student_organized";
  description: string | null;
  venue: string | null;
  organizers: (Omit<Organizer, "type"> & { type: string | null })[];
  categories: Pick<Category, "id" | "name">[];
  source_id: number | null;
  source_name: string | null;
  source_url: string | null;
}

function toCampusEvent(row: FeedEvent): CampusEvent {
  const summary = row.description?.trim() ?? "";
  return {
    id: row.id,
    slug: String(row.id),
    title: row.title,
    description: summary,
    shortDescription:
      summary.length > 125 ? summary.slice(0, 122) + "…" : summary,
    startDateTime: row.start_at,
    endDateTime: row.end_at ?? undefined,
    location: { id: row.id, name: row.venue ?? "Location to be announced" },
    organizers: row.organizers.map((organizer) => ({
      ...organizer,
      type: organizer.type?.replaceAll("_", " ") ?? "",
    })),
    categories: row.categories.map((category) => ({
      ...category,
      slug:
        category.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") +
        "-" +
        category.id,
    })),
    sources:
      row.source_id !== null && row.source_name
        ? [
            {
              id: row.source_id,
              name: row.source_name,
              url: row.source_url ?? undefined,
            },
          ]
        : [],
    officialStatus:
      row.official_status === "official" ? "official" : "student-organized",
    image: "/images/chambers-opening.jpg",
    imageAlt: "Chambers Building at Davidson College",
    featured: false,
    published: true,
  };
}

async function readFeed(params: Record<string, string>): Promise<FeedEvent[]> {
  if (!apiUrl || !key?.startsWith("sb_publishable_")) {
    throw new Error(
      "The CatCruxis events feed requires a Supabase URL and publishable key.",
    );
  }
  const endpoint = new URL("/rest/v1/events_feed", apiUrl);
  endpoint.search = new URLSearchParams(params).toString();
  const response = await fetch(endpoint, {
    headers: { apikey: key, "Accept-Profile": "catcruxis_api" },
  });
  if (!response.ok) throw new Error("Events feed request failed.");
  return response.json();
}

export async function getPublishedEvents(
  from: string,
  until: string,
): Promise<CampusEvent[]> {
  const events: CampusEvent[] = [];
  let afterId = 0;
  for (;;) {
    const rows = await readFeed({
      and: "(start_at.gte." + from + ",start_at.lt." + until + ")",
      id: "gt." + afterId,
      order: "id.asc",
      limit: "100",
    });
    if (rows.length === 0) return events;
    events.push(...rows.map(toCampusEvent));
    afterId = rows[rows.length - 1].id;
  }
}

export async function getPublishedEvent(
  id: string,
): Promise<CampusEvent | undefined> {
  if (!/^[1-9][0-9]{0,9}$/.test(id) || Number(id) > 2147483647)
    return undefined;
  const [row] = await readFeed({ id: "eq." + id, limit: "1" });
  return row ? toCampusEvent(row) : undefined;
}
