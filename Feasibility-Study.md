# Newton Cranes: Automatic YouTube Shorts to Instagram Reels
## Technical Feasibility Study

*Prepared December 2026. API facts reflect Meta and Google documentation as of mid-2026. Prices and limits marked **(verify)** change often, so confirm them on the vendor's page when you set things up.*

---

## 0. Executive summary

| Question | Answer |
|---|---|
| Can it be fully automated? | **Yes**, with one small change to your workflow (see the next row). |
| Can the system download your videos from YouTube? | **No, not through any official route.** The YouTube Data API has no endpoint for downloading videos. The only legitimate ways to get a file out are YouTube Studio's manual Download button and Google Takeout, and neither can be automated. Third-party downloaders break YouTube's Terms of Service and stop working without warning. |
| Simplest fix | When you export a Short, also save the **original MP4 into one Google Drive folder**. If you use *Google Drive for Desktop* and set your editor to export into that synced folder, this takes **zero extra effort**. The system uses YouTube only to read the title and description for the caption. |
| Can it publish Reels automatically? | **Yes, officially.** The Instagram Graph API's *Content Publishing* feature supports Reels. |
| Native scheduling through the API? | **No.** The API publishes immediately, so the system starts itself at 7:00 AM and 7:00 PM IST and publishes then. |
| Recommended build | A **small Python script run by GitHub Actions on a timer**, with Google Drive for files, a JSON file in the repository as the database, and GitHub's built-in failure emails plus Telegram for alerts. |
| Monthly cost | **₹0** (every part fits in a free tier). |
| Your daily involvement | None. You make the video, upload it to YouTube and export it into the Drive folder as usual. |

---

## 1. Recommended architecture

```
 YOU (normal workflow)
  ├─ Upload Short to YouTube (as today)
  └─ Export/save the same MP4 into  Google Drive › "NewtonCranes-Reels/Inbox"
                                          │
          GitHub Actions (free, cron, Asia/Kolkata slots 06:50 & 18:50 IST)
                                          │
   ┌──────────────────────────────────────┴───────────────────────────────┐
   │ publisher.py  (~300 lines Python)                                    │
   │ 1. Health check: Instagram token valid? publishing limit OK?         │
   │ 2. Scan Drive Inbox  → new files  → validate (ffprobe)               │
   │ 3. Read YouTube uploads (Data API) → match file ↔ video by duration  │
   │ 4. Build caption (title + cleaned description + hashtags)            │
   │ 5. Add to queue in state.json (sorted by YouTube publish time)       │
   │ 6. Take the oldest queued item → duplicate check against Instagram   │
   │ 7. Upload bytes to Instagram (resumable upload) → wait for FINISHED  │
   │ 8. Wait until exactly 07:00 / 19:00 IST → media_publish              │
   │ 9. Record result in state.json, move Drive file to "Published"       │
   └──────────────────────────────────────┬───────────────────────────────┘
                                          │
            On error: retry → if it still fails, Telegram message + GitHub email
```

**Why this design**

- **No server to maintain.** GitHub runs the job, so there are no updates, disks or uptime to look after.
- **Free.** A private repository gets 2,000 Actions minutes a month. This job needs about 700.
- **Exact publish times despite GitHub's timer drift.** GitHub's scheduled jobs often start 5–20 minutes late. The job starts at 06:50, prepares the upload, then **waits until 07:00:00 IST to publish**. If it starts after 07:00, it publishes immediately.
- **The database is a readable file** (`state.json`) in the repository. You can view it, and edit it in the browser if you ever need to (for example, to skip a video).
- **Failure email is built in.** GitHub emails the repository owner whenever a run fails, without any code.

---

## 2. Comparison of automation methods

| | **Custom script + GitHub Actions** (recommended) | **n8n self-hosted** | **Make.com** | **Zapier** | **Meta Business Suite** |
|---|---|---|---|---|---|
| Can it do the whole flow? | Yes | Yes (through HTTP nodes) | Mostly. Its Instagram module publishes Reels from a **public video URL**, so you also need file hosting. | Partly. Queue and 2-slot logic is awkward; multi-step Zaps need a paid plan. | **No API.** Manual scheduling only. |
| Queue + "never publish twice" | Easy, in code | Possible (data store or Sheet) | Possible (data store), but fiddly | Hard | Manual |
| Exact 7 AM / 7 PM IST | Yes, using the start-early-then-wait trick | Yes (Cron node, Asia/Kolkata) | Yes (scheduler, timezone setting) | Roughly (Schedule trigger) | Yes, but manually |
| Large video files | Uploaded straight from Drive to Instagram | Fine | Free plan caps files at 5 MB. Must use URL passthrough. | URL passthrough only | Fine |
| Monthly cost (approx.) | **₹0** | ₹0 (Oracle free VM) to ₹400–800 (small VPS); n8n Cloud ~₹2,000–2,400 **(verify)** | Free: 1,000 operations/month and a 15-minute minimum interval. Core ~₹800–950 **(verify)** | Free: 2-step only. Professional ~₹1,800–2,700 **(verify)** | ₹0 |
| Reliability | High. GitHub uptime; runs are logged. | Depends on your server | High | High | n/a |
| Maintenance | Very low. Occasional dependency bump. | **Medium**: OS, Docker and n8n updates, backups | Low, but changes to modules or pricing can break scenarios | Low | Daily manual work |
| Lock-in | None (plain Python) | Low | Medium | High | n/a |
| Long-term fit | ★★★★★ | ★★★☆☆ | ★★★☆☆ | ★★☆☆☆ | ★☆☆☆☆ |

**Verdict:** The custom script is the simplest option to run once it is written. It has no subscription and no server, and it handles every edge case in one place. **Plan B:** self-hosted n8n on an Oracle Cloud Always-Free VM, if you strongly prefer a visual builder.

*Other option considered:* third-party schedulers such as Buffer or Metricool have built-in time-slot queues and official Reels publishing, but connecting them to Drive and YouTube still needs Zapier or Make. That adds two subscriptions and gives no clear benefit.

---

## 3. Exact APIs and integrations

### 3.1 Google Drive API v3 (official, free)
| Call | Purpose |
|---|---|
| `files.list` with `q="'<InboxFolderId>' in parents and trashed=false"` | Find new videos |
| `files.get?alt=media` | Download the original bytes (no re-encoding) |
| `files.update` with `addParents` / `removeParents` | Move the file to `Published/` or `Failed/` |

Authentication: a **Google Cloud service account**. You share the Drive folder with the service account's email address. No OAuth pop-ups and no expiring tokens.

### 3.2 YouTube Data API v3 (official, free; 10,000 units/day quota)
| Call | Cost | Purpose |
|---|---|---|
| `channels.list?part=contentDetails&id=<channelId>` | 1 | Get the uploads playlist ID (one time) |
| `playlistItems.list?playlistId=UU…&maxResults=25` | 1 | Recent uploads |
| `videos.list?part=snippet,contentDetails&id=…` | 1 | Title, description, `publishedAt`, `duration` |

Authentication: a plain **API key**, which is enough because the data is public. About 6 units a day, far below the 10,000 quota.

*The RSS feed (`youtube.com/feeds/videos.xml?channel_id=…`) is free and needs no key, but it does not include video duration, which the matching step needs. The Data API is the better choice.*

**What YouTube officially does not offer:** any API for downloading video files. `captions.download` covers subtitles only.

### 3.3 Instagram Graph API: Content Publishing (official, free)

Recommended route: **"Instagram API with Facebook Login"**. It allows a **System User token that never expires**, which is what makes unattended running possible.

| Step | Call |
|---|---|
| 1. Create a Reel container (resumable) | `POST graph.facebook.com/v2X.0/{ig-user-id}/media` with `media_type=REELS`, `upload_type=resumable`, `caption=…`, `share_to_feed=true` → returns `id` and `uri` |
| 2. Upload the bytes | `POST rupload.facebook.com/ig-api-upload/v2X.0/{container-id}` with headers `Authorization: OAuth <token>`, `offset: 0`, `file_size: <bytes>`, and the file as the body |
| 3. Wait for processing | `GET /{container-id}?fields=status_code`, polled every 20–30 s until `FINISHED` (other values: `IN_PROGRESS`, `ERROR`, `EXPIRED`) |
| 4. Publish | `POST /{ig-user-id}/media_publish?creation_id={container-id}` → returns the media ID |
| Duplicate check | `GET /{ig-user-id}/media?fields=caption,timestamp,permalink&limit=50` |
| Quota check | `GET /{ig-user-id}/content_publishing_limit` |
| Token check | `GET /{ig-user-id}?fields=username` |

Resumable upload means **no public video URL is needed**. Google Drive share links do *not* work as `video_url`, because large files return an HTML "virus scan" page.

Containers expire after 24 hours. That is why the system creates the container only 10 minutes before the slot.

**Publishing limit:** each account can publish a limited number of posts through the API per rolling 24 hours (50–100, depending on the documentation version; **verify**). Two a day is far below it.

### 3.4 Notifications
- **GitHub Actions failure email** (built in, free)
- **Telegram Bot API** `sendMessage` (free, instant on your phone). This needs a bot token and your chat ID.

---

## 4. Account setup and permissions

### 4.1 Instagram and Meta
1. Create the Instagram account **@newtoncranes** and switch it to a **Professional → Business** account. Creator accounts also work, but Business is the right choice for a company.
2. Create a **Facebook Page** "Newton Cranes", or use an existing one, and **link the Instagram account to the Page** (Page Settings → Linked accounts → Instagram).
3. Create a **Meta Business Portfolio** (business.facebook.com) and add the Page and the Instagram account to it.
4. At developers.facebook.com, create an **App** (type: Business) owned by that Business Portfolio, and add the **Instagram Graph API** product.
5. Permissions: `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `business_management`.
6. **App Review is not needed** to publish to accounts you own and manage through your own business. The app can stay in Development mode. Business Verification is usually not needed for your own assets either **(verify during setup; Meta changes this)**.
7. Business Settings → **System Users** → create an Admin system user → assign the Page, the Instagram account and the App → **Generate token** with the permissions above and **Expiry: Never**.
8. Note the **IG User ID** (`GET /me/accounts?fields=instagram_business_account`).

*Alternative:* "Instagram API with Instagram Login" does not need a Facebook Page, but its tokens last 60 days and must be refreshed by code, which is one more thing that can break. Use it only if you cannot use a Facebook Page.

### 4.2 Google
1. Create a Google Cloud project, then enable the **YouTube Data API v3** and the **Google Drive API**.
2. Create an **API key** (restrict it to the YouTube Data API).
3. Create a **service account**, download its JSON key, and share the Drive folder `NewtonCranes-Reels` with the service account's email address as **Editor**.
4. Install **Google Drive for Desktop** on your editing PC and point your video editor's export folder at `NewtonCranes-Reels/Inbox`.

### 4.3 GitHub
1. Create a free GitHub account and a **private** repository.
2. Store these as encrypted **repository secrets**: `IG_TOKEN`, `IG_USER_ID`, `YT_API_KEY`, `YT_CHANNEL_ID`, `GDRIVE_SA_JSON`, `DRIVE_INBOX_ID`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.

---

## 5. Estimated monthly operating cost (INR)

| Item | Recommended setup | Notes |
|---|---|---|
| YouTube Data API | ₹0 | ~6 of 10,000 daily units |
| Instagram Graph API | ₹0 | |
| Google Drive | ₹0 | 15 GB free. Move files to `Published/` and auto-delete after 30 days, or keep them as an archive. A Short is about 20–80 MB, so about 1–5 GB a month if you keep everything. |
| GitHub Actions (private repo) | ₹0 | ~700 of 2,000 free minutes a month |
| Telegram | ₹0 | |
| **Total** | **₹0 / month** | |
| *Only if needed:* Google One 100 GB | ~₹130 / month | Only if you want to keep years of originals |
| *Plan B:* VPS for n8n | ₹400–800 / month | Not needed with the recommended setup |

---

## 6. Limitations and risks

| # | Risk | Official / workaround | Severity | Mitigation |
|---|---|---|---|---|
| 1 | YouTube cannot supply the video file | Official limitation | — | Drive folder workflow (zero effort with a synced export folder) |
| 2 | You forget to save the MP4 to Drive | Human | Medium | Daily check: a YouTube Short with no Drive file after 24 h → Telegram reminder |
| 3 | File ↔ YouTube video matched wrongly (two Shorts of identical length) | Workaround | Low | Match on duration ±1 s **and** upload date ±7 days, in chronological order. Ambiguous matches are held and reported, never guessed. |
| 4 | GitHub cron starts late or, rarely, skips a run | GitHub behaviour | Low | Start 10 min early. A missed slot only delays the queue, and the next run catches up (one video per slot, never two at once). |
| 5 | Instagram mutes audio (YouTube Audio Library or commercial music) | Platform policy | Medium | Use your own voice-over or royalty-free music cleared for all platforms |
| 6 | Meta changes API versions or permissions | Official, versioned | Low–Medium | Each Graph API version is supported for about 2 years. Pin a version and update once a year (a one-line change). |
| 7 | System User token revoked (admin removed, password reset, permission change) | Official | Medium | Every run checks the token first and sends **"Instagram token invalid: regenerate"** on Telegram, with instructions |
| 8 | Instagram processing error (bad encoding) | Official | Low | Validate with ffprobe first and re-encode automatically only if the file is out of spec |
| 9 | Reels reach can be lower for videos with watermarks or reposted content | Platform | Low | You upload original files, so there is no YouTube watermark |
| 10 | GitHub's free tier changes | Vendor | Low | The script is plain Python and moves to any ₹400 VPS or Oracle free VM in about 30 minutes |
| 11 | No native scheduled publishing through the API | Official limitation | — | The script publishes at the slot time itself |

---

## 7. Workflow diagram

```mermaid
flowchart TD
    A[You: upload Short to YouTube] --> Y[(YouTube channel)]
    B[You: export same MP4 into Drive Inbox] --> D[(Google Drive Inbox)]

    T{{GitHub Actions cron<br/>06:50 and 18:50 IST}} --> H[Health check:<br/>IG token + publish limit]
    H -- fail --> N1[Telegram + email:<br/>reconnect Instagram]
    H -- ok --> S[Scan Drive Inbox]
    S --> V{ffprobe valid?}
    V -- corrupt/unreadable --> F1[Move to Failed/ + notify]
    V -- out of spec --> R[Re-encode H.264/AAC] --> M
    V -- ok --> M[Match with YouTube upload<br/>duration ±1s, date ±7d]
    Y --> M
    M -- no match yet --> W[Wait; after 24h use<br/>filename caption + notify]
    M -- matched --> C[Build caption + hashtags]
    W --> Q
    C --> Q[(Queue in state.json<br/>sorted by publish date)]

    Q --> E{Queue empty?}
    E -- yes --> X[Skip slot, exit OK]
    E -- no --> DUP{Already on Instagram?<br/>title found in last 50 captions}
    DUP -- yes --> MP[Mark 'published manually'] --> E
    DUP -- no --> U[Create Reel container +<br/>resumable upload]
    U --> P{status FINISHED?}
    P -- ERROR/timeout --> RT[Retry up to 3x in this run]
    RT -- still failing --> F2[attempts+1, stay at head of queue;<br/>after 3 slots → Failed/ + notify]
    P -- FINISHED --> WT[Wait until 07:00:00 / 19:00:00 IST]
    WT --> PUB[media_publish]
    PUB --> OK[Save media ID + permalink,<br/>move file to Published/,<br/>commit state.json]
    OK --> TG[Optional Telegram:<br/>'Published: title + link']
```

**Video states:** `queued` → `published` | `published_manually` | `failed` (with `attempts`, `last_error`, `ig_media_id`, `permalink` and timestamps).

---

## 8. Video management

| Need | Approach |
|---|---|
| Retrieve originals | Drive API `files.get?alt=media`. You get the exact bytes you exported. |
| Temporary storage | The GitHub runner's disk (deleted after each run). Drive is the archive. |
| Validate | `ffprobe` checks the container, codecs, resolution, fps, duration and size against the Reels spec below |
| Preserve quality | **Upload untouched when the file is in spec**, which most editor and phone exports are. Re-encode only when it is not: `ffmpeg -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -ar 48000 -movflags +faststart` |
| Missing file | Detected through the YouTube-without-Drive check (risk #2) |
| Corrupted file | ffprobe fails → move to `Failed/` → notify → queue continues with the next video |

**Instagram Reels API spec (verify at build time):**

| Property | Requirement |
|---|---|
| Container | MP4 or MOV (moov atom at the front, i.e. `faststart`) |
| Video codec | H.264 or HEVC, progressive scan, closed GOP, 4:2:0 chroma |
| Audio | AAC, ≤ 48 kHz, mono or stereo, ~128 kbps |
| Frame rate | 23–60 fps |
| Resolution | Max 1920 px wide; **1080×1920 (9:16) recommended** |
| Aspect ratio | 0.01:1 to 10:1 accepted; 9:16 fills the screen |
| Duration | 3 s to 15 min through the API (Shorts are ≤ 3 min, so always fine) |
| File size | ≤ 300 MB |
| Bitrate | VBR, ≤ 25 Mbps |

---

## 9. Caption management

A rule-based template, with no AI needed:

```
{YouTube title}

{first paragraph of description, cleaned:
  – remove URLs, "subscribe", "like & share", timestamps, YouTube #shorts tag
  – trim to ~300 characters at a sentence boundary}

#NewtonCranes #EOTCrane #CraneManufacturing #IndustrialEngineering #MaterialHandling
{+ up to 3 keyword hashtags picked by simple keyword map, e.g. "hoist" → #ElectricHoist,
 "gantry" → #GantryCrane, "girder" → #DoubleGirderCrane}
```

- Instagram limits: 2,200 characters and 30 hashtags. The template uses about 400 characters and 5–8 hashtags.
- The hashtag lists and keyword map live in one small `config.yaml` that you can edit.
- *Optional later:* rewriting captions with an AI model (costs a few rupees a month). Skipped for now because the template is predictable and free.

---

## 10. Step-by-step implementation plan

| Phase | Steps | Who | Time |
|---|---|---|---|
| **1. Accounts** | Section 4: Instagram Business account, Facebook Page link, Business Portfolio, Meta App, System User token; Google Cloud project, API key, service account; Drive folders `Inbox/`, `Published/`, `Failed/`; GitHub private repo and secrets; Telegram bot | You (I give click-by-click instructions) | 1–2 h |
| **2. Build the script** | `publisher.py` (Drive scan, ffprobe, YouTube match, caption, queue, Instagram upload and publish, notify), `config.yaml`, `state.json`, `.github/workflows/publish.yml` (cron `20 1 * * *` and `20 13 * * *` UTC = 06:50 and 18:50 IST, plus manual run button, `concurrency` lock), unit tests for matching, caption and queue logic | Me | 1 session |
| **3. Dry run** | `DRY_RUN=true`: does everything except `media_publish` and prints what *would* post. Run it manually on 3–5 real videos. | Both | 1 day |
| **4. Test account live run** | Point at a throwaway Instagram Business test account; publish 2 Reels; check the caption, quality and cover frame | Both | 1 day |
| **5. Backfill decision** | Choose: queue all old Shorts (at 2 a day that drains the backlog over time) or only new ones from a start date | You | — |
| **6. Go live** | Switch the secrets to @newtoncranes, turn on the cron | Me | 10 min |
| **7. Watch week 1** | Check Telegram confirmations; tune captions and hashtags | You | 2 min/day |

---

## 11. Testing and failure-recovery strategy

### 11.1 Tests before go-live
- **Unit tests** (run on every code change in GitHub Actions): matching (same duration, no match, two candidates), caption cleaning (URLs, #shorts, length cut), queue order, a duplicate is never re-queued, empty queue → skip.
- **Spec test:** deliberately feed a 4:3 file, a 60 fps HEVC file, a corrupted file and a 0-byte file. Expect re-encode, upload, Failed/ and Failed/ respectively.
- **Fault injection:** wrong token → health-check alert; Instagram returns `ERROR` → retry then notify; kill the run mid-upload → the next run does not double-post.

### 11.2 Scenario handling

| Scenario | Behaviour |
|---|---|
| Several videos uploaded the same day | All are queued, sorted by YouTube publish time, one per slot |
| No new videos | The slot is skipped and the run exits successfully (no false alarm) |
| YouTube video found but no file in Drive | Telegram reminder after 24 h; nothing publishes until the file arrives |
| Drive file with no matching YouTube video | Waits 24 h, then publishes with a caption built from the filename and hashtags, and notifies you |
| Instagram API failure | 3 retries with back-off within the run; then stays at the head of the queue for the next slot; after 3 failed slots → `Failed/` + notify, and the queue moves on |
| Internet or GitHub outage | The run fails or is missed and GitHub emails you; the next slot carries on from `state.json`; nothing is lost or posted twice |
| Duplicate file (same video exported twice) | Detected by matching the same YouTube video ID, or the same file checksum → ignored |
| Video already posted manually on Instagram | Its title is found in the last 50 Instagram captions → marked `published_manually`, skipped |
| Run crashes after publishing but before saving state | The next run's Instagram caption check finds it → marked published, **no double post** |
| Invalid format | Automatic re-encode; if unreadable → `Failed/` + notify |
| Expired or invalid token (error 190) | Every run checks first → Telegram: "Instagram token invalid", with fix steps; the queue resumes automatically once you update the secret |
| Instagram permissions changed or account disconnected | Same as above (permission errors 10/200 are reported clearly) |
| Publishing limit reached | `content_publishing_limit` is checked → skip and notify |

### 11.3 Recovery is a single edit
- **Skip a video:** set its `status` to `skipped` in `state.json` on github.com.
- **Re-post a failed video:** move it from `Failed/` back to `Inbox/`.
- **Pause everything:** disable the workflow with one click in the GitHub Actions tab.
- **Publish now:** "Run workflow" button (manual trigger).

---

## 12. What is officially supported, and what is a workaround

| Component | Status |
|---|---|
| Reading channel uploads, titles and descriptions (YouTube Data API) | ✅ Official |
| Downloading your own video files from YouTube | ❌ No official API. Studio/Takeout are manual only. **Not used.** |
| Getting originals from Google Drive (Drive API) | ✅ Official |
| Publishing Reels (Instagram Content Publishing API, resumable upload) | ✅ Official |
| Never-expiring System User token | ✅ Official (Meta Business Settings) |
| Scheduled publishing through the Instagram API | ❌ Not offered. **Workaround:** the script publishes at slot time. |
| Pairing a Drive file with its YouTube video by duration and date | ⚠️ Our own logic (no platform gives this link). Safe because ambiguous matches are held, not guessed. |
| Detecting manual posts by caption title | ⚠️ Our own logic based on official data |
| GitHub Actions as the scheduler | ✅ Official GitHub feature. Timing drift is handled by the start-early-and-wait design. |

---

## 13. Decisions needed from you before building

1. **Facebook Page:** OK to create or link one? (It enables the never-expiring token. Strongly recommended.)
2. **Export habit:** can your editor export straight into a synced Drive folder? If you edit on your phone, use one "Save to Drive" tap instead.
3. **Old Shorts:** backfill them (and which ones) or only new uploads?
4. **Confirmation messages:** a Telegram message on every successful post, or only on failures?
