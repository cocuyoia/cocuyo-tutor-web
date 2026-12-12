# A math tutor that keeps working when the classroom Wi-Fi does not

Picture a ten-year-old in a rural primary school in Colombia. She opens a tutoring app, and the classroom internet drops every few minutes. Her teacher has no budget for a monthly AI subscription and a full class that needs help with fractions. Most chat tutors fail this student on the first dropped connection. That is the problem I built Cocuyo web to solve.

## Overview of the build

Cocuyo web is a math tutor for children that runs in the browser. The model is Cocuyo 2B, a small model I fine-tuned (GGUF Q4_K_M, 1.27 GB). It runs through WebAssembly with wllama, on the CPU, in a Web Worker. The student downloads the model once. After that the tutor works with no connection, and a service worker keeps the app shell offline.

When there is a connection, the tutor can answer from the cloud: AWS Lambda running llama-server with the same model file. The client falls back to the in-browser model if the cloud fails or takes more than 20 seconds. I built and tested the Lambda tutor locally. Its AWS deploy is still pending, so I do not claim it is live.

The teacher side runs on Amplify Gen 3. A teacher signs in with email and password (Better Auth), creates a classroom, shares a code, and sees anonymous counts per classroom. The backend is Postgres with row-level security. The app stores no student text and no personal data of minors. I built it with Claude Code and the `aws-amplify` skill from the AWS agent toolkit. The test suite has 142 passing tests.

## Why it matters

The student above does not need a better model. She needs a tutor that does not depend on a network she does not control. Her teacher needs to know whether the class is using the tool, without collecting data about children. The anonymous counts answer that: turns and lessons per day, per classroom, from a random device id. A classroom accepts at most 60 devices per day.

## The aha moment

I expected WebGPU to be the right choice, because it was faster on some turns. Then the safety check showed a wrong answer accepted as correct in one sample. One sample is not a study. But for a child's math tutor, a faster wrong answer is worse than a slower right one. I switched to CPU only. Measured in Chrome on a Mac, the model loads in 4.2 s the first time. The first token takes 10.7 s on turn 1, then 1.8 s and 1.5 s on turns 2 and 3. Generation runs at 13.3 to 15.7 tokens per second. That is slow enough to notice and fast enough to use.

## A tip that helped

Amplify Gen 3 limits a file to 100 MB and a build to 1 GB, so my 1.27 GB model could not live in Amplify hosting. I put it in a private S3 bucket behind CloudFront with Origin Access Control and added CORS and CORP headers. The second trap was threads: wllama needs cross-origin isolation, and `amplify.jsonc` has no headers setting. I set the COOP and COEP headers from Next.js `headers()`. I confirmed on an Amplify preview deploy that `crossOriginIsolated` is true. The `aws-amplify` skill, installed with `aws agent-toolkit add-skill`, kept Claude Code on the Gen 3 conventions while I built and deployed.

## What I learned and would do differently

I would test the cold start on Lambda before I wrote the fallback logic. The measured cold start is 275 seconds, and 264.5 s of that is model load, because the 1.87 GB container image loads lazily. Warm, a 30-token answer takes about 3 s. The fix is provisioned concurrency, which costs money per hour. I have not decided whether it is worth it, so the cloud tutor stays off until I do.

I would also run the code review earlier. A review before submission found and fixed six issues. Examples: a stale model version kept on disk, a capped classroom request that retried forever, and unbounded history sent to the model. A service worker also deleted the previous build cache under open tabs. Each one would have hurt a real classroom.

## What it costs to run

I did not measure a real monthly bill for this app. These are list-price calculations, not a bill.

- Amplify free tier: 100 GB of data transfer and 1 million requests per month.
- Model storage: 1.27 GB in S3 Standard at US$0.023 per GB-month is about US$0.03 per month.
- Model downloads: 30 students each download the model once. That is 30 x 1.27 GB = 38.1 GB. CloudFront pay-as-you-go includes 1 TB of data transfer out per month at no charge. Past that, it lists US$0.085 per GB for the next 9 TB in the United States, so one extra download costs about US$0.11.
- Cloud tutor: Lambda provisioned concurrency lists at US$0.0000033334 per GB-second in us-east-1. One 3008 MB instance costs US$25.38 per month at 24 hours a day, or US$8.46 at 8 hours a day.

After the first download, the in-browser tutor costs nothing per question. That is the main reason I built it this way.

## App category

Social Good. #social-good

## Links

- Live app: https://cocuyo-web.amplify.app
- Code repository: https://github.com/cocuyoia/cocuyo-tutor-web
- Demo video: [TODO: video URL]

Junior Rojas
