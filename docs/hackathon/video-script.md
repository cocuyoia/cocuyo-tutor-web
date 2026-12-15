# Cocuyo web demo script

Duration 2:45. English narration. The timing marks each scene boundary. The subtitle file follows the narration.

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:14 | Cocuyo brand imagery and the title of the offline school tutor. | Cocuyo is a school tutor that works without internet. I built Cocuyo web for the AWS Amplify your Ideas Competition. |
| 0:14–0:33 | Real home page catalog with all seven areas and the subject, grade and topic selector in the tutor. | The browser prepares Cocuyo during one visit with internet. Choose an area on the home page to open the tutor. The catalog covers seven areas. |
| 0:33–0:53 | Classroom network diagram and real A17 download page. The diagram contains no QR payload. | A separate Android prototype shares the model over a classroom network. The first QR code joins the teacher's Wi-Fi. The second opens the model download. The student imports the downloaded file into the prepared web tutor. |
| 0:53–1:25 | Real offline math example from an earlier version without the selector. Show the complete response and label the shortened wait. | Here is a real browser session with the network disabled. I open Cocuyo and ask how to add seven and five. The tutor answers while the network is still off. The model runs on the student's processor, in a browser worker. |
| 1:25–1:44 | Real teacher dashboard after the local test. Show the cropped counts without the classroom code. | When internet returns, the student device sends classroom counts. The teacher's panel shows active devices and completed turns. The sync sends no student names or conversation text. |
| 1:44–2:04 | Architecture diagram showing Amplify, model delivery and local inference. | Amplify Gen Three hosts the web app and handles teacher sign-in and the classroom database. CloudFront delivers the model from a private storage bucket. The AWS agent toolkit helped me implement the Amplify sign-in flow. |
| 2:04–2:22 | Engineering limits. Clearly label Lambda as a separate experiment. | I chose the CPU after a WebGPU test accepted a wrong answer. I also measured about two hundred seventy-five seconds for a cold Lambda response. The web demo runs its model locally. |
| 2:22–2:40 | Planned school pilot. Track offline use and review each hint against a chosen topic. | The school pilot is next. We plan to time model transfer and check offline use across devices. Teachers will rate each hint against its topic. Those observations will guide our next classroom test. |
| 2:40–2:45 | Public app link and source repository. | Silence. |

## Video description

```text
#AWSAmplifyCompetition

Cocuyo web is a school tutor that runs in the browser without internet after setup. Its catalog lists 439 topics across seven subject areas for grades 1 through 11. Students can choose a topic or ask a free question.

This demo shows the curriculum selector, an offline math example from an earlier version, a separate Android prototype for sharing the model over classroom Wi-Fi, and classroom counts from a local test.

App
https://cocuyo-web.amplify.app/

Source code
https://github.com/cocuyoia/cocuyo-tutor-web

#social-good
```
