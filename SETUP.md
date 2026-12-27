# Setup guide: Newton Cranes Reels publisher

You do this once, in about 1–2 hours. Each step ends with a value to **note down**. You paste them in at Steps 6–7.
Meta and Google sometimes rename menu items. If a label doesn't match exactly, look for the closest one.

| You will collect | Goes into |
|---|---|
| Instagram User ID | `config.json` → `instagram_user_id` |
| Instagram access token | GitHub secret `IG_TOKEN` |
| YouTube Channel ID | `config.json` → `youtube_channel_id` |
| YouTube API key | GitHub secret `YT_API_KEY` |
| Service account JSON key file | GitHub secret `GDRIVE_SA_JSON` |
| 3 Drive folder IDs | `config.json` → `drive_folders` |
| Telegram bot token + chat ID | GitHub secrets `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` |

---

## Step 1: Instagram Business account + Facebook **Page**

A personal Facebook *account* is not enough. The API needs a Facebook **Page** linked to Instagram.

1. Instagram app → Profile → ☰ → **Settings and privacy → Account type and tools → Switch to professional account → Business**. Pick the category "Industrial Company" or similar.
2. Facebook → **Pages → Create new Page** → "Newton Cranes" (skip this if the company already has a Page).
3. On the Page: **Settings → Linked accounts → Instagram → Connect account**, then log in to the Instagram account.

## Step 2: Meta Business Portfolio and App

1. Go to **business.facebook.com** → create a Business Portfolio called "Newton Cranes".
2. **Settings → Accounts → Pages → Add** the Newton Cranes Page.
3. **Settings → Accounts → Instagram accounts → Add** the Instagram account.
4. Go to **developers.facebook.com** → log in → **My Apps → Create App**.
   - Use case: **Other**. App type: **Business**.
   - Name "Newton Cranes Publisher". Business portfolio: **Newton Cranes**.
5. In the app dashboard, **Add product → Instagram** (choose "API setup with **Facebook** login").
6. Leave the app in **Development** mode. It only publishes to your own business's account, so App Review is not needed.

## Step 3: Never-expiring access token (System User)

1. business.facebook.com → **Settings → Users → System users → Add** → name "reels-bot", role **Admin**.
2. With reels-bot selected → **Assign assets**:
   - **Apps** → Newton Cranes Publisher → *Full control*
   - **Pages** → Newton Cranes → *Full control*
   - **Instagram accounts** → your account → *Full control*
3. **Generate token** → app: Newton Cranes Publisher → **Token expiration: Never** → tick these permissions:
   `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `business_management`
4. Copy the token → **note it as `IG_TOKEN`**. Treat it like a password: never post it in chats or emails.
5. Get your **Instagram User ID**: open this address in a browser, with the token pasted in place of TOKEN:
   `https://graph.facebook.com/v27.0/me/accounts?fields=name,instagram_business_account&access_token=TOKEN`
   The number inside `"instagram_business_account": {"id": "1784…"}` is your **Instagram User ID** (usually starts with 1784).
   If the `data` list is empty, recheck the asset assignment in step 2 above.

## Step 4: Google Cloud (YouTube + Drive access)

1. Go to **console.cloud.google.com** → create the project "newton-cranes-reels".
2. **APIs & Services → Library** → enable **YouTube Data API v3** and **Google Drive API**.
3. **APIs & Services → Credentials → Create credentials → API key**. Then **Edit → API restrictions → Restrict key → YouTube Data API v3** → Save.
   **Note it as `YT_API_KEY`.**
4. **Credentials → Create credentials → Service account** → name "reels-bot" → Done (no roles needed).
   Click the new service account → **Keys → Add key → Create new key → JSON**. A file downloads.
   **Keep this file private.** Also note the service account email (`reels-bot@…iam.gserviceaccount.com`).
5. **YouTube Channel ID:** youtube.com → your profile picture → **Settings → Advanced settings → Channel ID** (starts with `UC`).

## Step 5: Google Drive folders

1. In Google Drive, create a folder **NewtonCranes-Reels** with three folders inside: **Inbox**, **Published**, **Failed**.
2. Right-click **NewtonCranes-Reels → Share** → paste the **service account email** → **Editor** → untick "Notify" → Share.
3. Open each of the three folders and copy its ID from the address bar:
   `https://drive.google.com/drive/folders/`**`1AbCdEf…`** ← this part is the ID.
4. *(Recommended)* Install **Google Drive for Desktop** and set your video editor to export straight into `NewtonCranes-Reels/Inbox`. Then every exported Short is queued automatically.

## Step 6: Telegram alerts (5 minutes)

1. In Telegram, message **@BotFather** → `/newbot` → follow the prompts → **note the bot token**.
2. Open your new bot and press **Start**, then send it "hi".
3. Open `https://api.telegram.org/botBOT_TOKEN/getUpdates` in a browser (with your token in place of BOT_TOKEN). The number in `"chat":{"id": 123456789` is your **chat ID**.

## Step 7: Fill in config.json

Open `config.json` in this folder and replace the five `PASTE_…` values with what you noted. Nothing in this file is secret.
You can also edit the hashtags and the keyword → hashtag list here at any time.

## Step 8: GitHub (runs everything for free)

1. Create a free account at **github.com** → **New repository** → name `newton-cranes-reels` → **Private** → Create.
2. On the new repository page → **uploading an existing file** → drag in **all files of this folder, including the `.github` folder**.
   **Do not upload** the service-account JSON key file. If GitHub's web uploader skips the hidden `.github` folder, create the file manually instead:
   **Add file → Create new file** → name `.github/workflows/publish.yml` → paste the contents → Commit.
3. **Settings → Secrets and variables → Actions → New repository secret**. Add each of these:

   | Name | Value |
   |---|---|
   | `IG_TOKEN` | token from Step 3 |
   | `YT_API_KEY` | key from Step 4 |
   | `GDRIVE_SA_JSON` | open the downloaded JSON key file in Notepad and paste **the whole content** |
   | `TELEGRAM_BOT_TOKEN` | from Step 6 |
   | `TELEGRAM_CHAT_ID` | from Step 6 |

4. Make sure GitHub emails you about failures: profile picture → **Settings → Notifications → Actions → "Only notify for failed workflows"**, with email ticked.

## Step 9: Test, then go live

1. Put **one** video in Drive `Inbox`. Name it with its exact YouTube title for a guaranteed match.
2. GitHub repository → **Actions → Publish Reel → Run workflow** with **Dry run ticked** → Run.
   Expected result: a Telegram message "[DRY RUN] Would publish …" showing the full caption. Nothing is posted.
   If it fails, open the run's log. The error message says which value is wrong.
3. When the dry run looks right: **Run workflow** with **Dry run unticked**. The Reel is published immediately and you get a "✅ Published" message with the link.
4. That's it. From now on it runs on its own at **05:30 IST** every day: the oldest approved reel goes to YouTube and Instagram together. If either failed, it tries that one again at **17:30 IST**. Older reels that are on YouTube but not on Instagram wait until `"post_leftovers"` in `config.json` is `true`; then one goes out each day at 17:30.

---

## Day-to-day

| You want to… | Do this |
|---|---|
| Publish a new Short | Upload it to YouTube and put the original MP4 in Drive `Inbox`. Nothing else. |
| Publish old Shorts | Drop them into `Inbox`. They go out oldest-first, by YouTube date, ahead of newer ones. |
| Stop a queued video | Move it out of `Inbox` (to any other folder) |
| Retry a failed video | Move it from `Failed` back to `Inbox`. It is re-queued automatically. |
| Fix a wrong caption match | In `state.json` set that video's `"youtube_id"` to the right YouTube ID and `"status"` to `"waiting"` |
| Pause everything | GitHub → Actions → Publish Reel → **⋯ → Disable workflow** |
| Publish the next video right now | Actions → Run workflow (dry run unticked) |
| Change hashtags | Edit `config.json` on GitHub |

### If you get an alert

| Message | What to do |
|---|---|
| "Instagram health check failed … token invalid" | Repeat Step 3.3, then update the `IG_TOKEN` secret |
| "rename the file to the exact YouTube title" | Rename the Drive file to match the YouTube title. It is picked up at the next run. |
| "has no file in the Drive Inbox yet" | Upload that Short's original MP4 to `Inbox` |
| "cannot be published: … corrupted" | Re-export the video and put it in `Inbox` again |
| "failed (attempt 1/3)" | Usually temporary. It retries automatically at the next slot. |

### Once a year
Meta retires Graph API versions about 2 years after release. Once a year, change `"graph_version"` in `config.json` to the current version listed at developers.facebook.com/docs/graph-api/changelog.
