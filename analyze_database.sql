-- CatNexus Sprint 06 analysis
-- Use fixed dates on the November 4 snapshot so TEST and PROD are comparable.
-- The weekly window runs from November 19 at midnight in Davidson through
-- the end of November 25. Explicit offsets make it independent of session TZ.

-- Q1. What events took place November 19–25, and where were they held?
-- Techniques: basic retrieval, WHERE, ORDER BY, vw_event_overview.
SELECT title, start_time AT TIME ZONE 'America/New_York' AS starts_in_davidson,
       building_name, room_number, organizers
FROM public.vw_event_overview
WHERE start_time >= TIMESTAMPTZ '2026-11-19 00:00:00-05'
  AND start_time <  TIMESTAMPTZ '2026-11-26 00:00:00-05'
ORDER BY start_time, title, event_id;

-- Q2. On November 4, which events were coming up in the next three days?
-- Techniques: basic retrieval, vw_event_overview, fn_days_until_event.
SELECT title, start_time AT TIME ZONE 'America/New_York' AS starts_in_davidson,
       public.fn_days_until_event(start_time, DATE '2026-11-04') AS days_until
FROM public.vw_event_overview
WHERE start_time >= TIMESTAMPTZ '2026-11-05 00:00:00-05'
  AND start_time <  TIMESTAMPTZ '2026-11-08 00:00:00-05'
ORDER BY start_time, title, event_id;

-- Q3. Which ten organizers are listed on the most events?
-- Techniques: INNER JOIN, GROUP BY, COUNT.
SELECT o.organizer_name, COUNT(*) AS event_count
FROM public.organizer AS o
INNER JOIN public.event_organizer AS eo ON eo.organizer_id = o.organizer_id
GROUP BY o.organizer_name
ORDER BY event_count DESC, o.organizer_name
LIMIT 10;

-- Q4. How many events did each source list, including sources with no events?
-- Techniques: LEFT JOIN, GROUP BY, COUNT of a nullable column.
SELECT s.source_name, COUNT(DISTINCT es.event_id) AS event_count
FROM public.source AS s
LEFT JOIN public.event_source AS es ON es.source_id = s.source_id
GROUP BY s.source_name
ORDER BY event_count DESC, s.source_name;

-- Q5. Which events could students find on either WildcatSync or Davidson Events?
-- Techniques: UNION to count each shared event once, CTE, INNER JOIN.
WITH discoverable_events AS (
    SELECT es.event_id
    FROM public.event_source AS es
    INNER JOIN public.source AS s ON s.source_id = es.source_id
    WHERE s.source_name = 'WildcatSync'
    UNION
    SELECT es.event_id
    FROM public.event_source AS es
    INNER JOIN public.source AS s ON s.source_id = es.source_id
    WHERE s.source_name = 'Davidson College Events'
)
SELECT e.title, e.start_time AT TIME ZONE 'America/New_York' AS starts_in_davidson
FROM discoverable_events AS de
INNER JOIN public.event AS e ON e.event_id = de.event_id
ORDER BY e.start_time, e.title, e.event_id;

-- Q6. Which events were listed on more than one source?
-- Techniques: INNER JOIN, GROUP BY, HAVING, STRING_AGG.
SELECT e.title, e.start_time AT TIME ZONE 'America/New_York' AS starts_in_davidson,
       COUNT(DISTINCT s.source_id) AS source_count,
       STRING_AGG(DISTINCT s.source_name, ', ' ORDER BY s.source_name) AS sources
FROM public.event AS e
INNER JOIN public.event_source AS es ON es.event_id = e.event_id
INNER JOIN public.source AS s ON s.source_id = es.source_id
GROUP BY e.event_id, e.title, e.start_time
HAVING COUNT(DISTINCT s.source_id) > 1
ORDER BY source_count DESC, e.start_time, e.title, e.event_id;

-- Q7. What were the three most common category ranks for each source?
-- Techniques: CTEs, GROUP BY, DENSE_RANK OVER (PARTITION BY); keep ties.
WITH category_counts AS (
    SELECT s.source_name, c.category_name, COUNT(DISTINCT es.event_id) AS event_count
    FROM public.event_source AS es
    INNER JOIN public.source AS s ON s.source_id = es.source_id
    INNER JOIN public.event_category AS ec ON ec.event_id = es.event_id
    INNER JOIN public.category AS c ON c.category_id = ec.category_id
    GROUP BY s.source_name, c.category_name
), ranked_categories AS (
    SELECT source_name, category_name, event_count,
           DENSE_RANK() OVER (
               PARTITION BY source_name ORDER BY event_count DESC
           ) AS category_rank
    FROM category_counts
)
SELECT source_name, category_name, event_count, category_rank
FROM ranked_categories
WHERE category_rank <= 3
ORDER BY source_name, category_rank, category_name;

-- Q8. Which five buildings hosted the most events with a physical location?
-- Techniques: INNER JOIN, GROUP BY, ORDER BY, LIMIT.
SELECT b.building_name, COUNT(*) AS event_count
FROM public.event AS e
INNER JOIN public.location AS l ON l.location_id = e.location_id
INNER JOIN public.building AS b ON b.building_id = l.building_id
WHERE b.building_name <> 'Online / TBD'
GROUP BY b.building_name
ORDER BY event_count DESC, b.building_name
LIMIT 5;

-- Q9. Which events were online or had no known venue, and who hosted them?
-- Techniques: vw_event_overview, WHERE, ORDER BY.
SELECT title, start_time AT TIME ZONE 'America/New_York' AS starts_in_davidson,
       organizers
FROM public.vw_event_overview
WHERE building_name = 'Online / TBD'
ORDER BY start_time, title, event_id;

-- Q10. Which event titles appeared on multiple days in Davidson?
-- Techniques: CTE, GROUP BY, HAVING, COUNT DISTINCT, MIN, MAX.
WITH dated_events AS (
    SELECT title, CAST(start_time AT TIME ZONE 'America/New_York' AS DATE) AS event_date
    FROM public.event
)
SELECT title, COUNT(DISTINCT event_date) AS distinct_days,
       MIN(event_date) AS first_day, MAX(event_date) AS last_day
FROM dated_events
GROUP BY title
HAVING COUNT(DISTINCT event_date) > 1
ORDER BY distinct_days DESC, first_day, title;
