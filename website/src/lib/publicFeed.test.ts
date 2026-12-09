import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const row = {
  id: 72,
  title: "Public campus event",
  start_at: "2026-12-12T17:00:00Z",
  end_at: null,
  official_status: "student_organized",
  description: null,
  venue: "Chambers",
  organizers: [{ id: 31, name: "Astronomy Club", type: null }],
  categories: [{ id: 24, name: "Science & Technology" }],
  source_id: 3,
  source_name: "Davidson Events",
  source_url: "https://www.davidson.edu/events/public-event",
};

describe("the public CatCruxis feed", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("VITE_SUPABASE_URL", "https://catcruxis.example");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_example");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("loads pages from the read-only schema and preserves event IDs", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json([row]))
      .mockResolvedValueOnce(Response.json([]));
    vi.stubGlobal("fetch", fetch);
    const { getPublishedEvents } = await import("./publicFeed");
    const events = await getPublishedEvents(
      "2026-12-07T05:00:00Z",
      "2027-03-07T05:00:00Z",
    );
    expect(events).toMatchObject([
      {
        id: 72,
        slug: "72",
        published: true,
        categories: [{ slug: "science-technology-24" }],
        sources: [{ url: row.source_url }],
      },
    ]);
    expect(fetch.mock.calls[0][0].pathname).toBe("/rest/v1/events_feed");
    expect(fetch.mock.calls[0][1].headers["Accept-Profile"]).toBe(
      "catcruxis_api",
    );
    expect(fetch.mock.calls[1][0].searchParams.get("id")).toBe("gt.72");
  });

  it("looks up an event by ID without applying the list date range", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json([row]));
    vi.stubGlobal("fetch", fetch);
    const { getEventById } = await import("./events");
    expect((await getEventById("72"))?.title).toBe(row.title);
    expect(fetch.mock.calls[0][0].searchParams.get("id")).toBe("eq.72");
    expect(fetch.mock.calls[0][0].searchParams.has("and")).toBe(false);
  });

  it("reports API failures instead of loading demo events", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    const { getEvents } = await import("./events");
    await expect(getEvents()).rejects.toThrow("Events feed request failed");
  });
});
