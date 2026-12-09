# CatCruxis website

Run `npm ci` and `npm run dev` in `website/` for the fictional development demo. To use the read-only website feed, set both variables in `website/.env.local` and in the hosting environment when building the live site.

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Use the Supabase project URL and publishable key from the same project. Vite exposes these variables to browsers. Keep database passwords, secret keys, and service-role keys out of them.

## Release

1. Apply the migration to TEST with Supabase's database roles available. Before PROD writes, verify the project reference and compare PROD with the pinned class snapshot. Review existing Data API consumers before changing exposed schemas.
2. In the intended Supabase project's Data API settings, expose `catcruxis_api` and remove `public` from Exposed schemas. Keep `catcruxis_private` outside the exposed schemas. If `public` has existing Data API consumers, coordinate the change before rollout. Verify any enabled GraphQL endpoint also restricts access to the approved feed or disable it if unused. The local CLI configuration exposes the feed schema for development. Check the hosted project settings separately.
3. Use a privileged database connection to pick approved current events. Review the live title, start and end times, organizer names, and categories before publishing. Enter only reviewed details in `catcruxis_private.published_event`. The database already holds the source event record. This table stores the publication decision, optional venue, optional public description, and optional public source link. Remove the approval row to unpublish an event. Recheck an event when the base title or organizers change.
4. Using a signed-out client, verify the REST endpoint `/rest/v1/events_feed` accepts a GET with `Accept-Profile: catcruxis_api` and returns only approved events. Verify that writes to the feed are denied, and that the anonymous client cannot query `public.event`, `public.event_source`, or unrelated views and RPCs through any exposed schema. The API has an empty feed until events are approved.
5. Run `npm test` and `npm run build`. In a preview, test event search, Eastern Time dates, and direct event URLs. Configure SPA routing to serve `index.html` for direct links to event routes. Verify preview configuration before promoting it to the live site.

Example publication, with bound parameters for a reviewed event and an optional matching source row:

```sql
INSERT INTO catcruxis_private.published_event (
    event_id, public_description, public_venue, source_id, public_source_url
)
VALUES ($1, $2, $3, $4, $5)
ON CONFLICT (event_id) DO UPDATE
SET public_description = EXCLUDED.public_description,
    public_venue = EXCLUDED.public_venue,
    source_id = EXCLUDED.source_id,
    public_source_url = EXCLUDED.public_source_url;
```

To pause the feed, remove `catcruxis_api` from the hosted project's Exposed schemas.
