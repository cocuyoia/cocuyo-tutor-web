# Review guide

The question for each change: what can fail, and which check catches it.
Report a finding with `file:line` as evidence. Label it **Important**,
**Nit** or **Pre-existing**. Keep nits to 3 per review; skip style-only
comments. A comment that repeats across reviews moves into this file.

## What a failure looks like here

**Student privacy**
- Student text, names, or any personal data leaves the device. The server
  gets only counts: classroom code, day, engine, turns, lessons, and a
  random device id (`crypto.randomUUID()`).
- A log, error report or analytics call includes a chat message.

**Database (`migrations/`)**
- A table without grants, row level security and its policies in the same
  migration. `USING (true)` on private data. `SECURITY DEFINER`.
- An edit to a migration that is already applied. Schema changes are new
  files.
- A key that bypasses RLS in `NEXT_PUBLIC_*` or in client code.

**The tutor model**
- The download skips or weakens the sha256 check (`lib/modelo/verificar.ts`,
  `lib/modelo/esperado.ts`), or the expected hash changes without a new model.
- The model URL points to a host without CORS for the site's origin.
- `Cross-Origin-Opener-Policy` or `Cross-Origin-Embedder-Policy` in
  `next.config.ts` changes: `crossOriginIsolated` turns false and the tutor
  loses its threads.
- The tutor needs the network after the first download.

**Copy that lies**
- The home page, `/tutor` or `/profesor` claims something the code does not
  do ("works without internet", "what data is stored").

**Cost**
- A change that keeps cloud compute running all the time, or that sends
  every chat turn to the cloud by default.

**Secrets**
- `.env*`, `.secrets/`, keys or tokens in a commit.

## Skip

`node_modules/`, `.next/`, `package-lock.json`, `public/wllama/` and
`public/modelo-local/` (both copied, not tracked), `next-env.d.ts`.

## Needs a person

Changes to `migrations/`, auth and sign-in (`lib/profesor/`), the model
download and check (`lib/modelo/`), `amplify.jsonc`, `next.config.ts` and
`.github/` need the owner's review, not only an automated one.
