# CatCruxis (The CC) Documentation

**DAT 153 — Team SQLarpers**

## Project team

| Member | GitHub |
|---|---|
| Rainul Hakim | RainulHakim |
| Jonathan | Jogarenas |

| Sprint | Product Owner | Scrum Master | Developer |
|---|---|---|---|
| 01 | Rainul | Jonathan | Rainul & Jonathan |
| 02 | Jonathan | Rainul | Jonathan & Rainul |
| 03 | Rainul | Jonathan | Rainul & Jonathan |
| 04 | Jonathan | Rainul | Jonathan & Rainul |
| 05 | Rainul | Jonathan | Rainul & Jonathan |
| 06 | Jonathan | Rainul | Jonathan & Rainul |

## Source data


### Datasets and retrieval dates

| Dataset | Where it came from | Retrieved | Saved snapshot |
|---|---|---|---|
| WildcatSync public events | Davidson College's Campus Labs Engage [RSS feed](https://wildcatsync.davidson.edu/events.rss), containing public student organization and department events | November 4, 2026 | [`data/raw/wildcatsync.xml`](data/raw/wildcatsync.xml): 106 listings |
| Hurt Hub events | The Hurt Hub at Davidson College's [events API](https://hurthub.davidson.edu/wp-json/tribe/events/v1/events), provided through WordPress and The Events Calendar | November 4, 2026 | [`data/raw/hurthub.json`](data/raw/hurthub.json): 6 listings |
| Davidson College Events | Davidson College's [events website](https://www.davidson.edu/events), scraped from the paginated listings and individual event pages | November 4, 2026 | [`data/raw/davidson.json`](data/raw/davidson.json): 45 listings |


### Licenses and terms of use


- **WildcatSync:** the saved RSS feed supplies no explicit dataset license. Anthology's.

- **Hurt Hub:** no explicit dataset license is recorded in the saved API response.

- **Davidson College Events:** the [events website](https://www.davidson.edu/events) carries a Davidson College copyright notice and links to the [Davidson College Technology Terms of Service](https://www.davidson.edu/offices-and-services/technology-innovation/it-guidelines-policies/davidson-college-technology-terms-service). Those terms require compliance with copyright and prohibit unauthorized access or interference with services.

The external content is attributed to its original sources through `event_source.source_url`.

### Row origins by database table

This table describes the load implemented in the ETL notebook. “Fabricated” includes project-defined placeholders and fallback values used when a source omits information.

| Database table | Row origin | How rows are produced |
|---|---|---|
| `building` | External datasets | Distinct building names parsed and standardized from locations in all three datasets. Latitude and longitude remain NULL in the current ETL. |
| `location` | External datasets | Distinct building/room pairs parsed from the three datasets and linked to `building`. |
| `event` | External datasets | Cleaned event details from all three datasets, deduplicated by normalized title and start time. `official_status` is assigned by a ruler rather than supplied by a source.  |
| `organizer` | External datasets | Distinct WildcatSync hosts and Hurt Hub organizers, with spelling aliases normalized. |
| `category` | External datasets | Distinct WildcatSync and Hurt Hub categories after cleaning. Events without categories use a default `General` category. |
| `event_organizer` | External datasets | Generated from each event's organizers |
| `event_category` | External datasets | Generated from each event's categories, including `General` when no real category is available. |
| `source` | Migration | Three reference rows—WildcatSync, Hurt Hub, and Davidson College Events—inserted by [`20261105171601_reference_rows.sql`](supabase/migrations/20261105171601_reference_rows.sql). |
| `event_source` | External datasets | One link per distinct event/source pair, using the original event URL and the source ID from the migration. |



### WildcatSync field mapping

How the WildcatSync fields map to our tables:

| Feed field | Table.column |
|---|---|
| title | event.title |
| description | event.description |
| events:start / events:end | event.start_time / event.end_time |
| events:location | building.building_name and location.room_number |
| events:host | organizer.organizer_name, plus event_organizer |
| category | category.category_name, plus event_category |
| link | event_source.source_url |

### Hurt Hub field mapping

And the Hurt Hub fields:

| API field | Table.column |
|---|---|
| title | event.title |
| description | event.description |
| utc_start_date / utc_end_date | event.start_time / event.end_time |
| venue (name and address) | building.building_name and location.room_number |
| organizer (a list) | organizer.organizer_name, plus event_organizer |
| categories (a list) | category.category_name, plus event_category |
| url | event_source.source_url |

### Data characteristics and integration considerations

Things in the data that shaped the design: a WildcatSync event can have several hosts (one had nine), and Hurt Hub gives a list of organizers and a list of categories too. WildcatSync locations are free text, spelled different ways, and virtual events have a Zoom link there. Hurt Hub titles come HTML-encoded, so the ETL has to clean them.
 
## Database design

### How to rebuild the database

1. After applying the final migrations to PROD, drop and recreate the **TEST** database so it starts empty. 
2. From the repository root, run `supabase db push --db-url "$TEST_DATABASE_URL"` with your TEST connection URL to replay every migration in `supabase/migrations/`.
3. Set `DEV_DB_SERVER` and `TEST_DB_NAME` in your local `.env`. Open `etl/etl_pipeline.ipynb` with `etl/` as the working directory and keep `TARGET = "TEST"`.
4. Run the notebook from top to bottom using the same saved files in `data/raw/` that were used for PROD. Confirm that the notebook's checks pass.
5. Compare the row count of each table and the full results of all 10 queries in [`analyze_database.sql`](analyze_database.sql) on TEST and PROD.

#### Final rebuild results

**Rebuild test date** — December 8, 2026

All nine table counts matched. All ten queries returned nonempty, identical results on TEST and PROD.

| Table | TEST rows | PROD rows |
|---|---:|---:|
| `building` | 24 | 24 |
| `location` | 46 | 46 |
| `organizer` | 47 | 47 |
| `category` | 16 | 16 |
| `event` | 151 | 151 |
| `event_organizer` | 210 | 210 |
| `event_category` | 156 | 156 |
| `event_source` | 153 | 153 |
| `source` | 3 | 3 |

| Query | TEST rows | PROD rows | Result |
|---|---:|---:|---|
| Q1 | 11 | 11 | Equal |
| Q2 | 20 | 20 | Equal |
| Q3 | 10 | 10 | Equal |
| Q4 | 3 | 3 | Equal |
| Q5 | 145 | 145 | Equal |
| Q6 | 2 | 2 | Equal |
| Q7 | 15 | 15 | Equal |
| Q8 | 5 | 5 | Equal |
| Q9 | 19 | 19 | Equal |
| Q10 | 12 | 12 | Equal |

### ER diagram

![ER diagram](images/erd.jpeg)  

Made in dbdiagram.io from `images/schema.dbml` (copied in the appendix). Each line is a foreign key. The crow's foot end is the table that has the foreign key column. dbdiagram only draws the many side, so the rest is in these rules:

1. A location is in exactly one building. A building has zero or more locations.
2. An event is at exactly one location. A location has zero or more events. Online or undecided events use a location in a building called "Online / TBD".
3. An event has one or more organizers. An organizer has zero or more events (event_organizer).
4. An event has one or more categories. A category has zero or more events (event_category).
5. An event is on one or more sources. A source has zero or more events (event_source).

The database can't force "at least one" organizer, category and source on an event. We'll make sure of that in the Sprint 04 load script.

### 3NF analysis

#### Functional dependencies

Every table has a surrogate primary key (`table_name_id`), so that column determines all the others. The other dependencies:

- building: building_name is unique, so building_name determines latitude and longitude too.
- location: the pair (building_id, room_number) is unique, so it determines location_id.
- event: nothing besides the key. We tried title → description and title → location_id, but they don't hold. The Voter Registration Tabling events share a title and have different days and places.
- organizer and source: the name is unique, so it determines the other columns.
- category: category_name is unique.
- event_organizer, event_category: only the two foreign keys, which are unique as a pair.
- event_source: (event_id, source_id) is unique and determines source_url and date_found.

#### Normal forms

**1NF:** every column holds a single value. Hosts, categories and sources aren't stored as lists in event, they're in the bridge tables. Building and room are separate columns in location.

**2NF:** every table has a one-column primary key, so a column can't depend on only part of it. For event_source we also checked the pair (event_id, source_id), and source_url and date_found depend on the whole pair.

**3NF:** in every table the non-key columns depend only on the key. The one place this failed was the old location table, covered in Changes since Sprint 02.

#### Sprint 02 flags

| Flag | Result |
|---|---|
| location_name repeats building_name and room_number | Fixed. Removed location_name. |
| latitude and longitude depend on the building | Fixed. Moved to a new building table (Changes since Sprint 02). |
| Same place spelled different ways | Not a 3NF issue. UNIQUE constraints stop exact duplicates, and the ETL will clean up the spellings. |
| Weekly events repeat title and description | Fine. Each one is a separate event with its own date, and title doesn't determine any other column. |
| Organizer names differ between sources | Fine. organizer_name is unique and the ETL will match names up. |

We didn't denormalize anything.

### Changes since Sprint 02

1. Added the building table and moved latitude and longitude into it. Dropped location_name and building_name from location.
2. Event to location is exactly one everywhere (Sprint 02 said "at most one" in one place). Virtual events use the "Online / TBD" building so event.location_id can be NOT NULL.
3. Added data types, NOT NULL, UNIQUE and CHECK constraints.
4. Added a UNIQUE pair to each bridge table so the same link can't go in twice.
5. official_status is now `official` or `student_organized`, and organizer_type is `student_organization`, `department`, `campus_center` or `student_community`. These match the values in our frontend prototype.
6. source_type is `platform`, `website`, `email` or `student_submission`.
7. Deleting an event also deletes its rows in the bridge tables.

### Tables, views, and functions/procedures

#### Tables

- **building:** a place on campus with its coordinates. Also holds "Online / TBD" for virtual events.
- **location:** a building plus an optional room. Many events can share one.
- **event:** one event at one date and time. A weekly meeting is a new row each week.
- **organizer:** a group that hosts events, with a type.
- **event_organizer:** bridge table, one row per organizer hosting an event.
- **category:** a label like Social or Athletics.
- **event_category:** bridge table, one row per category on an event.
- **source:** where an event was found (WildcatSync, Handshake, Hurt Hub, email, student submission).
- **event_source:** bridge table, one row per event on a source, with the link and the date we found it.

Many-to-many relationships: event/organizer, event/category and event/source. The event table connects to four others (location, organizer, category, source). No self-referencing keys.

#### Views

**vw_event_overview**: each row is one event. It joins `event`, `location`, `building`, `event_organizer` and `organizer` to show an event's title, description, start and end time, official status, building, room, and all of its organizers combined into one comma-separated field. It's for students browsing what's on, and for anyone making a weekly events report: instead of writing the same five-table join every time, they query one view. Organizers are combined with `STRING_AGG` so an event with several hosts still appears only once. The view is created `WITH (security_invoker = true)`, so it runs with the permissions of whoever queries it.


#### Functions/procedures

**`fn_set_modified_at()`** is a trigger function used by all nine tables. Before PostgreSQL updates a row, the function sets `NEW.modified_at` to `now()` and returns the updated row. 

**fn_days_until_event(p_start_time TIMESTAMPTZ, p_as_of DATE)** returns an `INTEGER`: how many calendar days from `p_as_of` until the event starts, counted in Davidson's local time (America/New_York).

- `p_start_time`: the event's start time, usually `event.start_time`.
- `p_as_of`: the date to count from. Optional; defaults to today in Davidson.

Positive means the event is in the future, 0 means today, negative means it's past. If either input is NULL, it returns NULL.

```sql
SELECT fn_days_until_event('2026-11-25 23:00+00', '2026-11-19');   -- returns 6

SELECT title, fn_days_until_event(start_time) AS days_until
FROM vw_event_overview
ORDER BY start_time;
```

### Indexes

| Index | Columns | Query it supports |
|---|---|---|
| `ix_event_start_time` | `event(start_time)` | "What's on this week?": filtering events by a date range and sorting by start time |

We tested it with `EXPLAIN ANALYZE` on TEST (full plans in `migration_log.md`). Without the index, PostgreSQL ran a Seq Scan over all 151 events and then a separate Sort. With the index, it switched to an Index Scan that reads only the 14 events in that week, already in order (estimated cost 16.57 → 11.76, execution 0.196 ms → 0.169 ms). The time saved is tiny at our size, but a sequential scan grows with the table, while the index scan only reads the requested week.

## Analysis and reflection questions



### Data sourcing and integration

We collected real event listings from WildcatSync's RSS feed, the Hurt Hub's JSON API, and Davidson's events website. These sources had the titles, dates, descriptions, and locations our database needed, but getting the same information from each took some extraeffort. WildcatSync and Hurt Hub provided structured data. For Davidson, we had to follow the listing pages and visit each event page for its details. We saved the raw files so we could repeat the cleaning without downloading everything again.

The main challenge was making the sources fit the same schema without losing information. Some events had several hosts or categories, which supported our decision to use bridge tables. Locations were harder: one field could contain a building, a room, or a Zoom link. We standardized known building names, separated rooms, and used `Online / TBD` for missing or virtual locations. 

We removed cancelled listings, extra spaces, HTML tags, and encoded characters in titles and descriptions. We also removed repeated date and time text from Davidson descriptions. Dates came in different formats, and Davidson times had no time zone, so we treated those as America/New_York and converted all times to UTC. We matched duplicate listings by cleaned title and start time, keeping one event while preserving its source links.

Some gaps required our own rules. Missing organizers use `Davidson College` or `The Hurt Hub`, and missing categories use `General`. We also assign official status ourselves. These defaults help the data fit the schema, but they are assumptions. Coordinates and organizer types remain NULL.  Working with the real data showed us that meeting database constraints and accurately describing an event are separate challenges.

### Design reflection

One of our most useful design changes was separating buildings from locations. Several rooms can belong to the same building. Storing the building name and coordinates once lets each room reference that building and gives us a consistent way to count events by venue.

We used bridge tables because an event can have several organizers, several categories, or several sources. This lets us add a relationship by inserting a row, and unique pairs prevent the same relationship from being entered twice. We kept the base tables normalized and used `vw_event_overview` to give readers one row per event, with organizer names grouped together for display.

### Deployment and migration reflection

In Sprint 03 we deployed an empty schema, so mistakes were cheap. In Sprint 05 the database already held real data, so every change went in as a new migration (one for the view and function, one for the index), logged in migration_log.md, without editing schema/ or older migrations. These changes only added objects, so no existing rows or notebook code had to change.

Testing on TEST first caught real problems. Our two TEST databases have different names (_catcruxis and __catcruxis), so when the name was hard-coded in the notebook it broke for one of us. We fixed it by reading TEST_DB_NAME from each person’s .env. We also learned that migrations must be pushed to each TEST database separately. Smaller slips, like a CREATE DATABASE missing its semicolon and wrong filenames in the migration log, were caught and fixed before reaching PROD.

The rebuild test (drop TEST, replay every migration, run the notebook) gave the same row counts as before, proving the database can be rebuilt from the repository alone. Our main lesson: most problems came from setup and naming, not SQL, and TEST is where we found them.

### Project outcomes and learning

By the end of DAT 153, we had loaded 151 campus events from three sources and rebuilt the database from scratch on TEST. All nine table counts matched PROD, and all ten analysis queries returned the same results. Working with real event listings taught us how much data cleaning goes into making a database useful. It also gave us practice with SQL, schema design, migrations, and testing a database after deployment.

We really enjoyed working on this project and are grateful to Professor Benbow for his guidance throughout the course. Building a database around campus events made the work feel relevant to our lives at Davidson and got us more interested in working with data. We look forward to using what we learned in future projects.

## Acknowledgments

dbdiagram.io for the ER diagram.

## Appendix: DBML

```dbml
Table building {
  building_id integer [pk]
  building_name text [not null, unique]
  latitude numeric(9,6)
  longitude numeric(9,6)
}

Table location {
  location_id integer [pk]
  building_id integer [not null]
  room_number text
  indexes {
    (building_id, room_number) [unique]
  }
}

Table event {
  event_id integer [pk]
  location_id integer [not null]
  title text [not null]
  description text
  start_time timestamptz [not null]
  end_time timestamptz
  official_status text [not null]
}

Table organizer {
  organizer_id integer [pk]
  organizer_name text [not null, unique]
  organizer_type text
}

Table category {
  category_id integer [pk]
  category_name text [not null, unique]
}

Table source {
  source_id integer [pk]
  source_name text [not null, unique]
  source_type text [not null]
}

Table event_organizer {
  event_organizer_id integer [pk]
  event_id integer [not null]
  organizer_id integer [not null]
  indexes {
    (event_id, organizer_id) [unique]
  }
}

Table event_category {
  event_category_id integer [pk]
  event_id integer [not null]
  category_id integer [not null]
  indexes {
    (event_id, category_id) [unique]
  }
}

Table event_source {
  event_source_id integer [pk]
  event_id integer [not null]
  source_id integer [not null]
  source_url text
  date_found timestamptz [not null]
  indexes {
    (event_id, source_id) [unique]
  }
}

Ref: location.building_id > building.building_id
Ref: event.location_id > location.location_id
Ref: event_organizer.event_id > event.event_id
Ref: event_organizer.organizer_id > organizer.organizer_id
Ref: event_category.event_id > event.event_id
Ref: event_category.category_id > category.category_id
Ref: event_source.event_id > event.event_id
Ref: event_source.source_id > source.source_id
```