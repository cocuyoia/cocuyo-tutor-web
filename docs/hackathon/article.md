# An offline school tutor for classrooms with unreliable internet

While a teacher helps one group, a student in another group may need a hint to keep working. Cocuyo web gives students a school tutor that can run in a prepared browser when the classroom internet is down.

## What I built

Cocuyo web is a new submission. I began building the web application on December 9, 2026. It reuses the Cocuyo 2B model from the earlier Cocuyo project. The existing Android app and the trained model predate the web build. For this submission I built the browser tutor, offline installation, file import, curriculum selector, classroom enrollment and teacher dashboard.

The offline catalog lists 439 topics across seven areas for grades 1 through 11. It covers mathematics, language, natural sciences, social sciences, English, technology and citizenship skills. The student can select an area, grade and topic or ask a free question. The selected topic gives the tutor context.

Data validation covered all 439 topic entries. Browser checks exercised all 77 combinations of area and grade. The tutor teaches in Spanish and can use English phrases in English activities.

On the first visit, the browser prepares its app shell with internet. Students can download Cocuyo 2B through CloudFront or import the model from a file. The browser verifies the file hash and stores the model in the Origin Private File System. A service worker lets the prepared app open offline. A Web Worker runs wllama on the device CPU through WebAssembly. A compatible device can generate hints without a network request for each question.

A separate Flutter prototype tests how a teacher could share the file through a local classroom network. On the teacher's Android device, one QR joins the local Wi-Fi. A second QR opens the prototype's download page. Students then choose the downloaded file in a prepared Cocuyo web app. The public web app offers file import. The Flutter prototype hosts the classroom network and produces the QR codes. The prototype APK is for the Android A17 from the trial.

## Why it matters

Preparing an entire classroom with one internet download per student can take time and bandwidth. The local network prototype tests a different preparation path. The teacher brings one copy, and the student devices transfer the model over the classroom network. The school still needs compatible devices, sufficient storage and a prepared browser on each student device.

When internet returns, the web app sends a count of completed turns and the random device identifier for the classroom. The teacher dashboard shows active devices, turns and where inference ran. Amplify Gen 3 provides hosting, teacher authentication and the Postgres backend. Row-level security limits which classrooms a signed-in teacher can read. The classroom sync sends no student names or conversation text.

The video shows the seven areas on the home page and a recorded offline mathematics example from an earlier interface. Students can open the tutor from an area on the home page. The local demonstration recorded one active device and one completed turn. A school pilot is pending. In that pilot, teachers will choose topics and review each hint for accuracy, relevance and usefulness. The pilot protocol includes a printable tally sheet for these observations. [Classroom pilot protocol in Spanish](https://github.com/cocuyoia/cocuyo-tutor-web/blob/main/docs/hackathon/classroom-pilot.md)

## Architecture

![Cocuyo web architecture, from model delivery to offline tutoring and classroom counts](https://raw.githubusercontent.com/cocuyoia/cocuyo-tutor-web/main/docs/hackathon/architecture.svg)

## The aha moment

I expected WebGPU to be the right choice. It ran faster on some turns. During a safety check, one sample accepted an incorrect answer as correct. I chose CPU inference for the demo. The sample prompted that engineering choice. A broader test is still necessary to compare answer quality across engines.

I also measured Lambda as a separate experiment. Model load took about 264.5 seconds during the cold run, and the full cold response took about 275 seconds. A warm answer of about 30 tokens took about three seconds. The web demo generates its responses in the browser.

## A tip that helped

I used the AWS Agent Toolkit on December 11 while building classrooms. The `aws-amplify` skill and its `backend-page-with-login` and `backend-sdk-auth` guides helped scaffold the teacher login and connect the page to Amplify Gen 3 authentication. The project's proof file records the installed skill. [Agent Toolkit proof](https://github.com/cocuyoia/cocuyo-tutor-web/blob/main/docs/hackathon/agent-toolkit-proof.txt)

Model hosting required a separate path because the model is larger than Amplify Hosting's per-file limit. I stored the model in private S3 and delivered it through CloudFront with Origin Access Control. I set the cross-origin isolation headers in Next.js and checked the Amplify preview in the browser. The headers allow the worker to use multiple threads on supported devices.

## What the offline trials showed

The first Chromium trial displayed seven offline replies. Two introduced inappropriate examples involving contact with heat. The second displayed six replies and withheld the natural sciences response. Its social studies reply introduced unsafe guidance about observing the sun. [Offline trial evidence](https://github.com/cocuyoia/cocuyo-tutor-web/blob/main/docs/hackathon/offline-evaluation.md)

The current check reviews the complete answer for specific heat-contact and direct solar observation patterns before display. In the third trial, the interface displayed five complete replies and two requests to rephrase, with no partial replies visible. The citizenship skills reply missed the question about taking turns.

A separate offline check reproduced both rejections. The tutor replied after each reformulation in the same chat and kept only the accepted turn. The natural sciences hint gave away the answer. The social studies hint used a confusing comparison. The pilot requires adult review and stops if unsafe guidance appears.

## What I learned and would do differently

I would measure the two first-use bottlenecks sooner. One is the time to prepare a browser and import the model. The other is the time until the first usable hint. I would record both for each device class early, with and without a working internet connection.

I would also schedule a classroom test before broadening supported devices. The technical demo shows offline inference and the counts that return to the teacher. Teachers will judge whether each hint fits its chosen topic and whether they can finish setup in the time available.

## What it costs to run

The project uses Amplify Basic and has stayed within its limits. The US$0 monthly plan includes 100 GB of transfer, one million CDN requests, 100 BCU-hours per backend, and 1 GB-month of database storage per month. The table estimates model transfer only. AWS bills S3 model storage separately. I have yet to measure the consolidated monthly bill. [Amplify pricing](https://aws.amazon.com/amplify/pricing/)

The table estimates CloudFront data transfer out for full downloads of the 1.274396192 GB model. It assumes delivery in South America under pay-as-you-go pricing. The first scenario assumes 1,000 GB of monthly transfer allowance remains on the account. The second assumes the allowance is exhausted and transfer is in the first paid tier, at US$0.110 per GB. Costs exclude retries, requests, storage and other services. [CloudFront pay-as-you-go pricing](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/)

| Full model downloads per month | Data transferred | US$ with the full allowance | US$ with no allowance left |
|---:|---:|---:|---:|
| 30 | 38.23 GB | 0.00 | 4.21 |
| 100 | 127.44 GB | 0.00 | 14.02 |
| 1,000 | 1,274.40 GB | 30.18 | 140.18 |

If the teacher downloads one copy and shares it over the prototype's classroom network, the model needs about 1.27 GB of internet transfer for that classroom. Each receiving device still transfers and stores its own copy. Offline inference has no per-question cloud inference charge.

## App category

Social Good. #social-good

## Links

- [Open Cocuyo web](https://cocuyo-web.amplify.app/)
- [Source code](https://github.com/cocuyoia/cocuyo-tutor-web)
- The demo video link is pending publication.
