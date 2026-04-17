---
name: fetching-swagger-docs
description: Use when the user points to a Swagger/OpenAPI URL (or an internal service's docs) and asks how to call an endpoint, what the request/response shape is, or what auth/params it needs. Triggers on phrases like "check the swagger at ...", "how do I call /v1/foo on service X", "look at the API docs at <url>", or when wiring a new feature against an external/internal backend whose contract lives in a hosted Swagger UI.
---

# Fetching Swagger Docs

## Overview

Fetch a hosted Swagger / OpenAPI spec belonging to **another service** (outside this repo) and answer: _how do I call endpoint X?_ Output is a short usage summary — method, path, auth, params, request body, response shape, error codes. **This skill never generates client code** unless explicitly asked after the summary; it answers "how to use it".

## When to Use

- User gives a Swagger UI URL (`.../swagger`, `.../docs`, `.../api-docs`) or raw OpenAPI JSON/YAML URL
- User asks about an endpoint on a sibling service (e.g. `ms-robo-*`) whose contract is published via Swagger
- You need the request/response shape before wiring an API call in `src/features/<domain>/apis/`

## When NOT to Use

- Contract lives inside this repo (TS types / existing `apis/` file) → read the source
- User wants full client generation (codegen) → that is a different task; confirm explicitly first
- Public well-known APIs with stable training-data docs (GitHub, Stripe) → use `context7` / WebFetch directly

## Workflow (default: run the script)

**Primary path — use the helper script.** It handles URL resolution, auth, `$ref` resolution, and formatting in one shot. Only drop to manual steps if the script fails.

```bash
node .agents/scripts/fetch-swagger.mjs \
  --url "<swaggerUiOrSpecUrl>" \
  --token "<jwt>" \
  --op "<operationIdSubstring>"
```

Other useful flags:

- `--path "<regex>"` — filter by URL path (e.g. `--path "/portfolios"`)
- `--method get|post|...` — filter by HTTP method
- `--full` — dump the full spec (pipe to `jq`; don't paste into chat)
- `--json` — machine-readable output (enriched, `$ref`-resolved)
- Env fallbacks: `SWAGGER_URL`, `SWAGGER_TOKEN`

### Manual workflow (only if the script can't be used)

```dot
digraph swagger_flow {
    "Receive URL + target endpoint" [shape=doublecircle];
    "Resolve to raw spec URL" [shape=box];
    "Fetch spec (curl + Bearer)" [shape=box];
    "Auth error?" [shape=diamond];
    "Ask user for token / alt URL" [shape=box];
    "Extract target path+method" [shape=box];
    "Resolve $ref schemas" [shape=box];
    "Return usage summary" [shape=doublecircle];

    "Receive URL + target endpoint" -> "Resolve to raw spec URL";
    "Resolve to raw spec URL" -> "Fetch spec (curl + Bearer)";
    "Fetch spec (curl + Bearer)" -> "Auth error?";
    "Auth error?" -> "Ask user for token / alt URL" [label="yes"];
    "Auth error?" -> "Extract target path+method" [label="no"];
    "Ask user for token / alt URL" -> "Fetch spec (curl + Bearer)";
    "Extract target path+method" -> "Resolve $ref schemas";
    "Resolve $ref schemas" -> "Return usage summary";
}
```

1. **Resolve to raw spec URL.** Strip the UI fragment (`#/...`) and try in order:
   - `<base>/docs-json` (**NestJS default** — this repo's sibling services use `/docs` UI → `/docs-json` JSON)
   - `<base>/v3/api-docs` (Springdoc)
   - `<base>/swagger.json` or `<base>/openapi.json`
   - `<base>/swagger/v1/swagger.json` (.NET)
   - Last resort: fetch the UI HTML and grep for `url:` / `configUrl` in the inline config

2. **Fetch the spec with `curl`, not `WebFetch`.** `WebFetch` cannot send custom headers; internal specs require `Authorization: Bearer <token>`. Use:

   ```bash
   curl -sS -H "Authorization: Bearer $TOKEN" <specUrl> -o /tmp/swagger.json
   ```

   Then parse with `node -e` / `jq` to extract just the target operation. Do not paste the full JSON into chat.

3. **Handle auth failures.** On 401/403:
   - Ask the user for a token, or a pre-authenticated URL, or whether the spec is exposed unauthenticated at a different path
   - **Never** hardcode or guess tokens. Never echo tokens back to the user in summaries or commits.

4. **Extract target path + method.** From `paths[<path>][<method>]` pull: `summary`, `parameters`, `requestBody`, `responses`, `security`.

5. **Resolve `$ref`.** `$ref: "#/components/schemas/Foo"` → `components.schemas.Foo`. Recurse 2–3 levels for nested DTOs; stop at enums/primitives.

6. **Return usage summary** in the format below.

## Output Format

```
METHOD /path
Auth:    <scheme or "none">
Summary: <one line>

Path params:   name (type, required?) — description
Query params:  name (type, required?) — description
Headers:       name (type, required?) — description

Request body (application/json):
  { field: type[, optional], ... }   // include enum values inline

Success 2xx:
  { field: type, ... }

Errors:
  400 — <shape or message>
  401 — ...
  404 — ...

Notes:
  - apiManager already injects `companyId` on POST/PUT/PATCH (see CLAUDE.md). Override explicitly if this service expects a different company scope.
  - Any non-obvious quirks (pagination shape, nullable fields, date format, etc.)
```

Then — **and only then** — if the user asks, propose a `src/features/<domain>/apis/` function matching this repo's pattern (typed object, `apiManager` import, queryKeys hierarchy on the consumer side).

## Token Discipline

Swagger specs can be megabytes. Protect the main context:

- Prefer WebFetch with a narrow prompt ("return only `paths['/v1/foo']` and referenced schemas") over fetching the whole spec
- If the spec must be fully parsed, dispatch an `Explore` subagent with the URL + target endpoint and ask for the usage summary under ~300 words
- Never paste the entire spec into chat

## Common Mistakes

| Mistake                                                            | Fix                                                                                                        |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Fetching the Swagger UI HTML and trying to parse endpoints from it | Fetch the JSON spec URL (`/v3/api-docs`), not the UI                                                       |
| Dumping the full OpenAPI doc into context                          | Extract only the target path + its `$ref`s                                                                 |
| Guessing auth scheme                                               | Read `securitySchemes` + the endpoint's `security` field                                                   |
| Ignoring `companyId` auto-injection                                | This repo's `apiManager` injects it; flag if the target service expects it absent or under a different key |
| Expanding every `$ref` recursively                                 | One level deep is usually enough; enums stay inline                                                        |
| Generating client code without being asked                         | Summarize first; code on explicit follow-up                                                                |

## Red Flags — STOP

- About to paste full swagger JSON into chat → STOP, narrow the fetch
- About to hardcode a bearer token you saw somewhere → STOP, ask the user
- About to write `apis/<file>.ts` before confirming the summary is correct → STOP, summary first
- Target service not identified (which host? which version?) → STOP, ask

## Quick Reference

| Task                           | Tool                                                                       |
| ------------------------------ | -------------------------------------------------------------------------- |
| Fetch + extract in one shot    | `node .agents/scripts/fetch-swagger.mjs --url <u> --token <t> --op <id>`   |
| Manual fetch (auth required)   | `curl -sS -H "Authorization: Bearer $TOKEN" <specUrl>`                     |
| Large spec survey              | `--full` → pipe to `jq`, or dispatch `Explore` subagent                    |
| Resolve `$ref`                 | Script does it (2–3 levels); manually: look up `components.schemas.<Name>` |
| Sanity-check against this repo | Read `src/core/api/apiManager.ts` + a neighbor `features/*/apis/*.ts`      |

## The Bottom Line

Run `.agents/scripts/fetch-swagger.mjs` with `--url`, `--token`, `--op`. Summarize the output in the fixed format. Don't generate code unless asked. Don't leak tokens. Don't flood context.
