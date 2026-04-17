# Session: SonarQube gate fixes — mfe-robo-admin + ms-robo-admin

Date: 2026-04-15
Wing: robo
Rooms: mfe_robo_admin, ms_robo_admin

## Topics

- SonarQube gate failures across two repos: FormEvent deprecation, nullish coalescing, mutable public static class fields.
- React 19 `@types/react` deprecates `FormEvent` and `FormEventHandler`.
- Unrelated user report: "mất luôn 2 nút export mới thêm luôn rồi" (export buttons appeared missing) — turned out unrelated to the fix; buttons gated by `isBackOffice && reports:export` permission.

## Key decisions

### FormEvent deprecation (mfe-robo-admin)

**Replacement type chosen:** `SubmitEvent<HTMLFormElement>` from `react`, per the JSDoc in `@types/react/index.d.ts`:

> @deprecated FormEvent doesn't actually exist.
> You probably meant to use ChangeEvent, InputEvent, SubmitEvent, or just SyntheticEvent instead depending on the event type.

Secondary change: replaced `e.target as HTMLFormElement` with `e.currentTarget` where applicable — `SubmitEvent<HTMLFormElement>` types `currentTarget` correctly without needing a cast.

Files touched (11):
- `src/core/components/FormModal.tsx`
- `src/core/utils/formDataToRecord.ts`
- `src/core/utils/formDataToRecord.test.ts`
- `src/features/account-groups/components/AccountGroupFormModal.tsx`
- `src/features/instruments/components/ImportInstrumentsModal.tsx`
- `src/features/portfolio-management/components/TemplateFormModal.tsx`
- `src/features/portfolio-management/components/RequestChangeModal.tsx`
- `src/features/system-settings/components/ChangePasswordTab.tsx`
- `src/features/system-settings/components/ParameterEditModal.tsx`
- `src/features/user-management/components/BulkImportUsersModal.tsx`
- `src/features/user-management/components/UserFormModal.tsx`

Imports changed from `type { FormEvent }` / `type FormEvent` → `type { SubmitEvent }` / `type SubmitEvent`. Note: `SubmitEvent` is also a DOM global — the type-only import shadows it in-module; verified via `tsc`.

### Nullish coalescing — two-step fix (mfe-robo-admin)

File: `src/features/portfolio-management/hooks/useUserPortfolios.ts:124`

Initial SonarQube rule: prefer `??` over `||`. First attempt used a ternary:

```ts
const parsedName = match?.[1]?.trim();
const filename = parsedName
  ? parsedName
  : `${fallbackPrefix}-${new Date().toISOString().slice(0, 10)}.xlsx`;
```

SonarQube then flagged "Unnecessary use of conditional expression for default assignment." Final fix — tighten regex to `+` so the capture group can never be empty, then use `??`:

```ts
const match = disposition?.match(/filename[^;=\n]*=["']?([^"';\n]+)["']?/);
const filename =
  match?.[1].trim() ?? `${fallbackPrefix}-${new Date().toISOString().slice(0, 10)}.xlsx`;
```

Principle: when SonarQube flags both `||` and ternary for the same default, eliminate the empty-string edge case at the regex level so `??` is safe.

### Mutable public static class fields (ms-robo-admin)

File: `test/unit/core/application/portfolio/queries/shared/run-xlsx-worker.spec.ts`

SonarQube flag: "Make this public static property readonly" on the test-double's `static lastInstance` / `static lastArgs`. But those fields are reassigned each construction — `readonly` is semantically wrong.

Fix: refactor to module-level `workerState` object, removing the class-API leak entirely.

```ts
const workerState: {
  lastInstance?: FakeWorker;
  lastArgs?: { path: string; data: unknown };
} = {};

class FakeWorker extends EventEmitter {
  terminate = jest.fn();
  constructor(path: string, opts: { workerData: unknown }) {
    super();
    workerState.lastInstance = this;
    workerState.lastArgs = { path, data: opts.workerData };
  }
}
```

Test assertions updated from `FakeWorker.lastInstance` → `workerState.lastInstance!`. All 3 tests pass, 100% coverage retained.

## Verbatim quotes

- User (initial): "fail sonarqube gate, fix: src/core/components/FormModal.tsx ... 'FormEvent' is deprecated."
- User (follow-up): "mfe still 1 issue: src/.../portfolio-management/hooks/useUserPortfolios.ts — Unnecessary use of conditional expression for default assignment."
- User (follow-up): "ms-robo-admin still have 2 sonarqube: test/.../portfolio/queries/shared/run-xlsx-worker.spec.ts — Make this public static property readonly."
- User (confusion): "mất luôn 2 nút export mới thêm luôn rồi" — resolved by showing diff only touched `downloadBlob` filename parsing.

## Lessons

1. SonarQube may flag a pattern *and* its obvious replacement — sometimes the fix is to remove the choice entirely (e.g., tighten regex so nullish fallback is sufficient).
2. React 19's `@types/react` puts the recommended replacement directly in the `@deprecated` JSDoc — read the types before guessing.
3. For test-double "last instance" trackers, prefer module-level mutable state over public static mutable class fields — avoids both SonarQube noise and API leakage.
4. When a user reports a regression, check the actual git diff scope first — the change may be unrelated to the reported symptom.

## Commands run

- `bun run typecheck` (mfe-robo-admin) — clean
- `bun run test src/core/utils/formDataToRecord.test.ts` — 2/2 pass
- `bun run test src/features/portfolio-management/hooks/useUserPortfolios.test.tsx` — 9/9 pass
- `bun run build` (mfe-robo-admin) — succeeds
- `bun run test -- test/unit/core/application/portfolio/queries/shared/run-xlsx-worker.spec.ts` (ms-robo-admin) — 3/3 pass, 100% coverage

## Version bump

`mfe-robo-admin` bumped to 1.4.4 (commit e63e35d) after the FormEvent/nullish-coalescing fixes.
