live-enrich Edge Function

Purpose:
- Fetch paper metadata from OpenAlex by DOI or OpenAlex ID
- Optionally enrich missing abstract from Semantic Scholar
- Upsert normalized records into `authors` and `papers` tables

Request body (POST):

```json
{
  "doi": "10.1038/s41586-019-1666-5",
  "story_summary": "optional custom story summary"
}
```

or

```json
{
  "openalex_id": "W2741809807"
}
```

Environment variables:
- SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY
- OPENALEX_MAILTO (optional, recommended)
- SEMANTIC_SCHOLAR_API_KEY (optional)

Deploy:

```bash
supabase functions deploy live-enrich
```

Serve locally:

```bash
supabase functions serve live-enrich --env-file backend/.env
```
