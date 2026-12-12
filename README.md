# Cocuyo web

Cocuyo web is a math tutor for children that runs in the browser. It is for primary-school students in Colombia whose classroom internet is unreliable, and for their teachers.

The Cocuyo 2B model (GGUF Q4_K_M, 1.27 GB) runs inside the browser with WebAssembly ([wllama](https://github.com/ngxson/wllama)), on the CPU, in a Web Worker. The student downloads the model once. After that the tutor works with no connection, and a service worker keeps the app shell offline.

With a connection, the tutor can answer from the cloud (AWS Lambda running `llama-server` with the same GGUF). The cloud tutor is built and tested locally. Its AWS deploy is pending.

A teacher signs in, creates a classroom, shares a code, and sees anonymous usage counts per classroom.

## Architecture

```
Student browser                                     Teacher browser
+-------------------------------------+             +----------------+
| Next.js app (/tutor)                |             | /profesor      |
|  Web Worker: wllama + GGUF (CPU)    |             +-------+--------+
|  Service worker: offline app shell  |                     |
|  IndexedDB: anonymous usage counts  |                     | Better Auth
+--------+----------------+-----------+                     | (email + password)
         |                |                                 |
 model download     counts (when online)                     |
         |                |                                 |
+--------v------+  +------v---------------------------------v------+
| CloudFront    |  | Next.js route handlers (/api/v1)              |
| (OAC)         |  |  validate counts -> public.registrar_conteo   |
|   |           |  +------+----------------------------------------+
| private S3    |         |
| bucket (GGUF) |  +------v---------------------------+
+---------------+  | Amplify Gen 3 backend:           |
                   | Postgres + row-level security    |
                   +----------------------------------+

Optional cloud tutor (deploy pending):
  browser --(turns)--> AWS Lambda (llama-server + GGUF), falls back to the in-browser model
```

Amplify Gen 3 limits a file to 100 MB and a build to 1 GB, so the model cannot live in Amplify hosting. It lives in a private S3 bucket behind CloudFront with Origin Access Control, CORS and CORP headers.

Wasm threads need cross-origin isolation. `next.config.ts` sets `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` in `headers()`, because `amplify.jsonc` has no headers setting.

## Run it locally

Requirements: Node 22, Docker (for the local backend), the AWS CLI with the `amplifygen3` command, and a copy of the model file `cocuyo-2b-Q4_K_M.gguf`.

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Link the GGUF (git ignores both the link and the env file) and point the app at it:

   ```bash
   mkdir -p public/modelo-local && ln -s <path>/cocuyo-2b-Q4_K_M.gguf public/modelo-local/
   echo 'NEXT_PUBLIC_MODELO_URL=/modelo-local/cocuyo-2b-Q4_K_M.gguf' >> .env.local
   ```

   The system prompt is `public/prompt/tutor_system.md`. It is in git: it is a reduced prompt written for the web. `npm run dev` and `npm run build` copy the wllama wasm files to `public/wllama/`.

3. Start the backend and the dev server. The command starts the local backend (gateway, Postgres, auth) in Docker, then runs `npm run dev` with `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` set:

   ```bash
   aws amplifygen3 local run
   ```

   To run only the dev server, use `npm run dev`. The tutor works without the backend. The teacher pages and the count sync need it.

### Optional: cloud tutor

Set `NEXT_PUBLIC_NUBE_URL` to the endpoint of the cloud tutor. Without it the cloud is off and only the in-browser model answers. With it, the page pings the endpoint when the chat opens. While the cloud starts or fails, the in-browser model answers. If a cloud turn fails or takes more than 20 s, the in-browser model answers that turn. The page retries the cloud after 1, 2 and 4 minutes, then stops until the page reloads. The endpoint contract is in `lib/motor/nube.ts`.

The Lambda function lives in `nube/`. `handler.py` starts `llama-server` with the GGUF. It accepts a direct invocation or a Function URL event. An invalid request returns 400 without loading the model. The server keeps the recent turns that fit in the context (at most 40 turns and 12,000 characters) and rejects chat-template markers. To build the image, copy the GGUF to `nube/modelo.gguf` and run this from the repository root:

```bash
docker build -f nube/Dockerfile -t cocuyo-nube .
```

## Tests

```bash
npx vitest run
npx tsc --noEmit
npx eslint .
python3 -m unittest discover -s nube
```

In a fresh clone, run `npx next typegen` before `tsc`: Next.js generates
`LayoutProps` and the `.svg` module types.

GitHub Actions runs lint, types, tests and the build on every push to
`development` and on every pull request (`.github/workflows/ci.yml`).
To run the same checks before each push and to block pushes to `main`:

```bash
git config core.hooksPath .githooks
```

## Deploy on Amplify Gen 3

`amplify.jsonc` already exists. It runs `npm ci`, then `npx @aws-amplifygen3/adapter-nextjs`, and publishes `.amplify`. It also enables the backend with email and password auth. The SQL migrations are in `migrations/`.

```bash
aws amplifygen3 deploy
```

By default the app deploys to the preview environment. Production URL: https://cocuyo-web.amplify.app

The model file is not part of the Amplify build. Upload it to the private S3 bucket behind CloudFront and set `NEXT_PUBLIC_MODELO_URL` to the CloudFront URL.

## Privacy

What the app stores:

- On the student's device, in IndexedDB (`cocuyo-conteos`): anonymous counts per classroom code, day and engine (`local` or `nube`). The app syncs them when the device is online.
- In Postgres, table `public.conteo`: a random device id, a day, the engine, a number of turns and a number of lessons. Nothing else.
- In Postgres, table `public.aula`: the classroom code, the teacher's id, and an optional active topic. Row-level security lets a teacher read and change only their own classrooms and counts.
- A classroom accepts counts from at most 60 devices per day.

What the app does not store:

- No student text. The database has no column for conversations.
- No personal data of minors. Students have no account and no access to the Data API. The web server validates each count and writes it with a server-only function.
- The cloud tutor does not store or log the turns it receives (`nube/handler.py`: "El texto de los alumnos no se escribe en los logs").

## License

Apache-2.0. See `LICENSE`.
