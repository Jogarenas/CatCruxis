CREATE SCHEMA catcruxis_private;
CREATE SCHEMA catcruxis_api;

REVOKE ALL ON SCHEMA catcruxis_private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SCHEMA catcruxis_api FROM PUBLIC, anon, authenticated;

CREATE TABLE catcruxis_private.published_event (
    event_id INTEGER PRIMARY KEY REFERENCES public.event(event_id) ON DELETE CASCADE,
    public_description TEXT,
    public_venue TEXT,
    public_source_url TEXT CHECK (public_source_url ~ '^https://[^[:space:]]+$'),
    source_id INTEGER REFERENCES public.source(source_id),
    CHECK (public_source_url IS NULL OR source_id IS NOT NULL)
);

ALTER TABLE catcruxis_private.published_event ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON catcruxis_private.published_event FROM PUBLIC, anon, authenticated;

-- The view reads as its owner so callers need no privileges on the base tables.
-- Row publication is determined by the explicit allowlist join.
CREATE VIEW catcruxis_api.events_feed
WITH (security_barrier = true, security_invoker = false)
AS
SELECT
    e.event_id AS id,
    e.title,
    e.start_time AS start_at,
    e.end_time AS end_at,
    e.official_status,
    p.public_description AS description,
    p.public_venue AS venue,
    COALESCE((
        SELECT jsonb_agg(
            jsonb_build_object(
                'id', o.organizer_id,
                'name', o.organizer_name,
                'type', o.organizer_type
            ) ORDER BY o.organizer_id
        )
        FROM public.event_organizer AS eo
        JOIN public.organizer AS o ON o.organizer_id = eo.organizer_id
        WHERE eo.event_id = e.event_id
    ), '[]'::jsonb) AS organizers,
    COALESCE((
        SELECT jsonb_agg(
            jsonb_build_object('id', c.category_id, 'name', c.category_name)
            ORDER BY c.category_id
        )
        FROM public.event_category AS ec
        JOIN public.category AS c ON c.category_id = ec.category_id
        WHERE ec.event_id = e.event_id
    ), '[]'::jsonb) AS categories,
    s.source_id,
    s.source_name,
    p.public_source_url AS source_url
FROM catcruxis_private.published_event AS p
JOIN public.event AS e ON e.event_id = p.event_id
LEFT JOIN public.source AS s ON s.source_id = p.source_id;

REVOKE ALL ON catcruxis_api.events_feed FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA catcruxis_api TO anon, authenticated;
GRANT SELECT ON catcruxis_api.events_feed TO anon, authenticated;
