#!/usr/bin/env node
// Fetch an OpenAPI spec from an internal service and extract one or more operations.
//
// Usage:
//   node .agents/scripts/fetch-swagger.mjs --url <swaggerUrlOrSpecUrl> [--token <jwt>] \
//        [--op <operationId|substring>] [--path <pathPattern>] [--method <get|post|...>] \
//        [--full] [--json]
//
// Env fallbacks: SWAGGER_URL, SWAGGER_TOKEN
//
// Resolution order for the raw spec URL when given a Swagger UI URL:
//   <base>/docs-json            (NestJS default when UI is /docs)
//   <base>/v3/api-docs          (Springdoc)
//   <base>/swagger.json
//   <base>/openapi.json
//   <base>/swagger/v1/swagger.json
// If the input URL already returns JSON, it is used as-is.

const args = parseArgs(process.argv.slice(2));
const url = args.url || process.env.SWAGGER_URL;
const token = args.token || process.env.SWAGGER_TOKEN;

if (!url) {
  console.error('ERROR: --url <swaggerUrl> is required (or set SWAGGER_URL).');
  process.exit(2);
}

const headers = token ? { Authorization: `Bearer ${token}` } : {};

const spec = await resolveAndFetchSpec(url, headers);
if (args.full) {
  process.stdout.write(JSON.stringify(spec, null, 2));
  process.exit(0);
}

const matches = findOperations(spec, {
  op: args.op,
  pathPattern: args.path,
  method: args.method,
});

if (matches.length === 0) {
  console.error('No operations matched. Try --op <substring> or --path <pattern>.');
  console.error(`Spec has ${Object.keys(spec.paths || {}).length} paths. Use --full to dump.`);
  process.exit(1);
}

if (args.json) {
  process.stdout.write(JSON.stringify(matches.map((m) => enrich(m, spec)), null, 2));
  process.exit(0);
}

for (const m of matches) {
  printSummary(enrich(m, spec), spec);
  console.log('');
}

// ---------- helpers ----------

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) {
      out[key] = true;
    } else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

async function resolveAndFetchSpec(input, headers) {
  const u = new URL(input);
  u.hash = '';
  const candidates = [u.toString()];
  const base = `${u.protocol}//${u.host}`;
  // If the path looks like UI, also try common spec endpoints.
  const uiPaths = ['/docs', '/swagger', '/swagger-ui', '/api-docs', '/swagger-ui/index.html'];
  if (uiPaths.some((p) => u.pathname.startsWith(p)) || !u.pathname.endsWith('.json')) {
    candidates.push(
      `${base}/docs-json`,
      `${base}/v3/api-docs`,
      `${base}/swagger.json`,
      `${base}/openapi.json`,
      `${base}/swagger/v1/swagger.json`,
    );
  }

  let lastErr;
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { headers });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok) {
        lastErr = new Error(`${candidate} → HTTP ${res.status}`);
        continue;
      }
      if (!ct.includes('json')) {
        // Might still be JSON served as text/plain; try parse.
        const txt = await res.text();
        try {
          return JSON.parse(txt);
        } catch {
          lastErr = new Error(`${candidate} → not JSON (content-type: ${ct})`);
          continue;
        }
      }
      return await res.json();
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(
    `Failed to fetch OpenAPI spec. Tried:\n  ${candidates.join('\n  ')}\nLast error: ${lastErr?.message}`,
  );
}

function findOperations(spec, { op, pathPattern, method }) {
  const results = [];
  const paths = spec.paths || {};
  const methodRe = method ? new RegExp(`^${method}$`, 'i') : null;
  const pathRe = pathPattern ? new RegExp(pathPattern) : null;

  for (const [p, methods] of Object.entries(paths)) {
    if (pathRe && !pathRe.test(p)) continue;
    for (const [m, operation] of Object.entries(methods)) {
      if (!['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(m)) continue;
      if (methodRe && !methodRe.test(m)) continue;
      if (op) {
        const needle = op.toLowerCase();
        const opId = (operation.operationId || '').toLowerCase();
        const summary = (operation.summary || '').toLowerCase();
        if (!opId.includes(needle) && !summary.includes(needle) && !p.toLowerCase().includes(needle)) {
          continue;
        }
      }
      results.push({ path: p, method: m, operation });
    }
  }
  return results;
}

function enrich({ path, method, operation }, spec) {
  return {
    path,
    method: method.toUpperCase(),
    operationId: operation.operationId,
    summary: operation.summary,
    description: operation.description,
    tags: operation.tags,
    security: operation.security ?? spec.security,
    parameters: (operation.parameters || []).map((p) => resolveRefs(p, spec, 2)),
    requestBody: operation.requestBody ? resolveRefs(operation.requestBody, spec, 3) : null,
    responses: Object.fromEntries(
      Object.entries(operation.responses || {}).map(([code, r]) => [code, resolveRefs(r, spec, 3)]),
    ),
  };
}

function resolveRefs(node, spec, depth) {
  if (depth <= 0 || node == null || typeof node !== 'object') return node;
  if (node.$ref && typeof node.$ref === 'string') {
    const resolved = derefPointer(spec, node.$ref);
    if (resolved) return resolveRefs(resolved, spec, depth - 1);
  }
  if (Array.isArray(node)) return node.map((n) => resolveRefs(n, spec, depth - 1));
  const out = {};
  for (const [k, v] of Object.entries(node)) out[k] = resolveRefs(v, spec, depth - 1);
  return out;
}

function derefPointer(spec, ref) {
  if (!ref.startsWith('#/')) return null;
  const parts = ref.slice(2).split('/').map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~'));
  let cur = spec;
  for (const p of parts) {
    if (cur == null) return null;
    cur = cur[p];
  }
  return cur;
}

function printSummary(op, spec) {
  const auth = describeAuth(op.security, spec);
  console.log(`${op.method} ${op.path}`);
  console.log(`Auth:    ${auth}`);
  if (op.summary) console.log(`Summary: ${op.summary}`);
  if (op.operationId) console.log(`OpId:    ${op.operationId}`);
  console.log('');

  const byIn = (where) => (op.parameters || []).filter((p) => p.in === where);
  for (const [label, where] of [['Path params', 'path'], ['Query params', 'query'], ['Headers', 'header']]) {
    const list = byIn(where);
    if (list.length) {
      console.log(`${label}:`);
      for (const p of list) {
        const t = p.schema?.type || p.schema?.$ref || 'any';
        const req = p.required ? 'required' : 'optional';
        console.log(`  ${p.name} (${t}, ${req})${p.description ? ' — ' + p.description : ''}`);
      }
      console.log('');
    }
  }

  if (op.requestBody) {
    const content = op.requestBody.content || {};
    const jsonSchema = content['application/json']?.schema;
    if (jsonSchema) {
      console.log('Request body (application/json):');
      console.log(indent(JSON.stringify(jsonSchema, null, 2), 2));
      console.log('');
    } else {
      console.log(`Request body: content-types=${Object.keys(content).join(',') || 'unknown'}`);
    }
  }

  console.log('Responses:');
  for (const [code, r] of Object.entries(op.responses || {})) {
    const jsonSchema = r.content?.['application/json']?.schema;
    const desc = r.description || '';
    if (jsonSchema) {
      console.log(`  ${code} — ${desc}`);
      console.log(indent(JSON.stringify(jsonSchema, null, 2), 4));
    } else {
      console.log(`  ${code} — ${desc}${r.content ? ' (' + Object.keys(r.content).join(',') + ')' : ''}`);
    }
  }
}

function describeAuth(security, spec) {
  if (!security || security.length === 0) return 'none';
  const schemes = spec.components?.securitySchemes || {};
  return security
    .map((s) =>
      Object.keys(s)
        .map((name) => {
          const scheme = schemes[name];
          if (!scheme) return name;
          if (scheme.type === 'http') return `${scheme.scheme}${scheme.bearerFormat ? ' ' + scheme.bearerFormat : ''}`;
          if (scheme.type === 'apiKey') return `apiKey(${scheme.in}:${scheme.name})`;
          return `${scheme.type}`;
        })
        .join(' + '),
    )
    .join(' OR ');
}

function indent(s, n) {
  const pad = ' '.repeat(n);
  return s
    .split('\n')
    .map((l) => pad + l)
    .join('\n');
}
