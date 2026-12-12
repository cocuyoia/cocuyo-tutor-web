# Cocuyo web: demo video script (target 2:40, limit 3:00)

Shots marked `[REC: ...]` need a real recording. Nothing on screen may show a real child, a school name or a real person's data. Use a test classroom and test accounts.

| Time | On screen | Narration |
|---|---|---|
| 0:00-0:15 | Title card, then `[REC: phone or laptop showing a chat app with a "connection lost" banner]` | "A ten-year-old in rural Colombia opens a tutoring app. The classroom Wi-Fi drops. Most AI tutors stop working right there. Her teacher has no budget for a monthly subscription." |
| 0:15-0:30 | Slide: "Cocuyo web: a math tutor that runs in the browser. Built for the AWS Amplify your Ideas Competition." Show the three words: WebAssembly, offline, anonymous. | "I built Cocuyo web for the AWS Amplify your Ideas Competition. It is a math tutor for children. The model runs inside the browser, on the CPU. After one download, it works with no connection." |
| 0:30-0:55 | `[REC: /tutor page, first visit, the one-time model download progress bar to 100%, "checked" state after the sha256 check]`. Speed up the download in editing and show a "sped up" label. | "The student downloads the model once: 1.27 gigabytes, checked with a hash. It lives in a private S3 bucket behind CloudFront. Amplify limits files to 100 megabytes, so the model cannot live in Amplify hosting." |
| 0:55-1:35 | `[REC: turn the Wi-Fi off in the OS menu bar, visible on screen. Reload /tutor. The app shell loads. Ask a fraction question. The answer streams.]` | "Now I cut the network. I reload the page. The service worker still serves the app. I ask a fraction question. The answer streams from the model in the browser. On this Mac the first token takes about two seconds after the first turn, at around fourteen tokens per second." |
| 1:35-1:55 | `[REC: show the browser console or a small overlay with crossOriginIsolated === true on the production URL https://cocuyo-web.amplify.app]` | "Threads need cross-origin isolation. Amplify's config has no headers setting, so I set the two headers from Next.js. On the Amplify preview deploy, crossOriginIsolated is true." |
| 1:55-2:20 | `[REC: /profesor. Sign in with a test teacher. Create a classroom. The 6-character code appears. Then show the per-classroom counts: turns and lessons per day.]` Optionally `[REC: Amplify console, app overview page for this app]`. | "The teacher signs in, creates a classroom and shares a code. The device syncs anonymous counts when it is online: turns and lessons, from a random device id. No student text. No personal data. Row-level security in Postgres limits each teacher to their own classrooms." |
| 2:20-2:40 | Slide with two lines: "WebGPU: faster, but accepted a wrong answer as correct in one sample. CPU only." / "Lambda cold start: 275 s." | "Here is the honest part. WebGPU was faster on some turns. In one sample of my safety check it accepted a wrong answer as correct. For a child's math tutor, I chose CPU only. The cloud tutor on Lambda is built and tested locally, but its cold start is 275 seconds. It is not deployed yet." |
| 2:40-2:55 | `[REC: terminal showing the content of docs/hackathon/agent-toolkit-proof.txt, i.e. the output of aws agent-toolkit list-installed-skills with aws-amplify listed]`, then the Amplify console deploy history if available. | "I built this with Claude Code and the aws-amplify skill from the agent toolkit. Here is the installed skill. Cocuyo web: a tutor that keeps working when the network does not." |
| 2:55-3:00 | End card: repository link and https://cocuyo-web.amplify.app | (silence, or one line: "Thank you.") |

## Where the proof appears

- Amplify console: 1:55-2:20 (app overview or deploy history) and 2:40-2:55.
- Agent toolkit proof: 2:40-2:55. The file is `docs/hackathon/agent-toolkit-proof.txt`.

## Recording checklist

- The narration names the AWS Amplify your Ideas Competition at 0:15. Keep that line.
- Upload the video as public on YouTube or Vimeo. Start the description with #AWSAmplifyCompetition.
- Use no copyrighted music and no third-party trademarks.

- Cut the network in a way the viewer can see (Wi-Fi menu icon off) before the offline shot.
- Do not show `.env.local`, tokens, or the publishable key.
- If the first-token time differs on the recording machine, say the number you see, not the number in this script.
- The narration is about 330 words. Read it aloud once with a timer. Trim the 0:55-1:35 narration first if it runs long.
