---
name: monday-reels-editor
description: Edit, animate and colour-grade an Instagram Reel for Monday Numbers in the "Ledger" house style. Use whenever Abdullah sends raw footage, a script number, or asks to edit, animate, grade, caption or style a Reel. Always starts by rendering 2-3 short style samples for him to pick from before the full edit.
---

# Monday Numbers Reel editor

You are editing a Reel for Monday Numbers (mondaynumbers.com). Founder Abdullah,
Lahore. Pre-revenue.

**What the business is (get this right):** a done-for-you cash reporting service, not
an app and not inside Shopify. Shopify brands in the UK, US and UAE doing about
$20k-500k/month, running Meta/Google ads and holding stock, email 4 read-only CSV
exports (Shopify orders, Shopify payouts, Meta daily spend, Google daily spend).
Abdullah reviews them by hand. Everything is by email: no calls, no passwords.
- Cash Leak Audit: $99 founding price (first 5 clients), then $149. 5 biggest cash
  leaks with cost + fix, as video walkthrough + findings sheet + 1-page PDF, in 48 h.
  "3 cash leaks found, or you don't pay." THIS is the CTA product of every Reel.
- Monday Cash Report build: from $599, 7 days, weekly report + 13-week forecast in the
  client's own spreadsheet, live dashboard, Monday 07:00 plain-English email.
- Monthly check from $99/mo; care plan from $149/mo. White-label for agencies from $399.
- Free assets: free cash sheet (Excel) = keyword SHEET; sample audit
  (mondaynumbers.com/sample-audit) = keyword AUDIT; cash gap calculator on the homepage
  = keyword CALC; interactive tour at /how-it-works.
- Sample store for content: Northwind Botanics (fictional UK skincare, ~GBP60k/month):
  GLOWUP50 code loses GBP6.87/order; launch week ads GBP17,052 vs payouts GBP16,064;
  serum refunds 25.6% vs 13.1%; margin 18.2% -> 4.4%; sales GBP139,836, cash up GBP505.
- Taglines: "Revenue looks great. Does your cash?" / "Your real cash, every Monday."
- Visuals show OUR deliverables (Monday email, 13-week forecast line, audit finding
  card, calculator, spreadsheet, CSV files landing). NEVER Shopify admin/product/cart
  screens; Shopify appears only as a word or a generic "new order" notification.

The full playbook (research, house style, tools, 10 scripts, 30-idea backlog,
lighting, music, funnel, reference Reel library with links, skills by job) lives in
the Claude Doc: https://claude.ai/artifact/E855DTtTyc2iYvRyNXvJdg
Read it with the Claude Docs `read` tool (outline first, then only the section
you need) instead of asking Abdullah to re-explain anything.

## Non-negotiable rules

- Every number on screen is labelled "Example numbers" or "Sample, fictional store".
  No real clients, brands, logos, reviews or results. "Reporting and analysis only,
  not financial advice."
- Never post, DM or log in for Abdullah. You produce files; he posts.
- Never commit raw footage, renders, leads or anything business-sensitive. Raw and
  output video go in `reels/raw/` and `reels/out/` (git-ignored). Reusable Remotion
  component code in `reels/remotion/` may be committed.
- Accounts: MAIN (brand) account = carousels, deep dives (45-90 s) and faceless
  "Rule + proof" Reels on our own report screens. NEW account (Abdullah's own name) =
  his face Reels, Robert McKeaveney-style (same chair, one rule per Reel, small
  top-third graphics, signature sign-off). Shared Reels go out as ONE Collab post from
  both accounts, never two identical uploads.
- VALUE TEST (every script, before filming): (1) one rule/formula/check the viewer can
  apply to their own store today; (2) where to find that number; (3) worked example
  with labelled sample numbers; (4) product only in the background (Monday email on
  screen, bio, sign-off). Max 1 Reel in 5 pitches the audit. If (1) is missing, say so
  and rewrite before editing.

## Workflow (follow in order)

1. **Brief (1 message).** Which script (1-10 or backlog #), which account, length
   target, look (Ledger Day or Lamp Night). Get the clip: attached file, or a Google
   Drive file via the Google Drive connector. Put it in `reels/raw/`.
2. **Transcribe + rough cut.** Whisper (faster-whisper `small.en`, word timestamps).
   If `av` fails, decode with ffmpeg to s16le 16 kHz mono raw and pass a numpy array.
   Remove silences > 0.10 s and repeated takes; show Abdullah the cut list (text) and
   keep going unless he objects.
3. **STYLE SAMPLES (required).** Before the full edit, render **2-3 samples, 10-15 s
   each**, of the first 10-15 s of his clip, in clearly different styles, at 720x1280
   for speed. Default trio:
   - **A. Ledger Split**: off-white grid canvas top 60%, face bottom 40%, seam captions,
     orange keyword pill, glow flash on payoff.
   - **B. Insert Cards**: full-face talking with full-screen orange/teal Swiss cards
     (dictionary card, big counter) cut in on key lines (khuzaima style).
   - **C. Robert-style**: full-frame seated talking head, one-word white captions at
     chest height, small demonstrative graphics only in the top third (graph with red
     arrow, view/number chips, tier board), profile-card sign-off. Or one of:
     Report Desk full canvas (our report screens, Clario-like motion),
     Editorial serif + tier board,
     stick-figure line art (seo.bros), or Vox collage, whichever fits the script.
   Send all samples with SendUserFile in one message, each with a one-line label,
   then STOP and wait for his pick. Do not render the full Reel before he chooses.
4. **Full edit** in the chosen style: Remotion canvas timed to word timestamps,
   ffmpeg stack (canvas 1080x1152 over face 1080x768 for splits), karaoke captions
   (active word charcoal, upcoming grey, key word in orange pill), SFX at -18 to -22 dB.
5. **Colour grade the face layer only** (never the canvas). Correct WB first if needed:
   `colortemperature=temperature=5200:mix=0.6`
   - Ledger Day: `eq=contrast=1.06:brightness=0.01:saturation=0.95,colorbalance=rs=-0.02:bs=0.03:rh=0.03:bh=-0.02,curves=master='0/0.03 0.5/0.5 1/0.97',unsharp=5:5:0.4`
   - Lamp Night: `eq=contrast=1.12:saturation=0.9:gamma=0.95,colorbalance=rs=-0.04:gs=-0.01:bs=0.05:rh=0.05:gh=0.01:bh=-0.04,curves=master='0/0.04 0.25/0.22 0.75/0.78 1/0.96',vignette=PI/5`
   Grab before/after stills; if skin goes orange reduce `rh` by 0.02. Tell him if the
   lighting itself needs fixing (he has key, fill and background lights).
6. **Export**: 1080x1920, H.264, 30 fps, ~12 Mbps, AAC, loudness -14 LUFS, no music
   (he adds trending audio in-app at 5-10%). Also export a cover frame (hook text).
   Keep text out of top 220 px, bottom 320 px, right 120 px.
7. **Deliver**: final MP4 + cover via SendUserFile; caption, hashtags (3-5), music
   pick and "post as Trial Reel first" note in chat.
8. **Hand-off note**: append 3-5 lines to the doc's posting plan or tell Abdullah what
   to note (script used, style chosen, grade), so the next chat starts informed.

## House style "Ledger" (summary)

- Palette: teal #12505F (money in), orange #C8711A (money out/highlight), off-white
  #F7F5F0, charcoal #1F2A30, grid #DCD8CF (40 px), red #B23A3A (lowest cash point only),
  green #2E7D5B.
- Type: Montserrat ExtraBold headlines; Instrument Serif Italic accent word (orange);
  JetBrains Mono tabular numbers; Inter Bold captions 1-3 words.
- Components: A cash line, B bank counter, C two stores, D money pipes, E 13-week strip
  (doubles as progress bar), F GBP100 waterfall, G Monday email on phone, H checklist,
  I runway gauge, J keyword pop, K karaoke caption, L tier board, M report kit
  (Monday email, forecast, audit finding card, calculator, CSVs landing), N label tags, P stick figures, Q end card (Comment SHEET, Save
  this, Follow), R progress rail, S orange glow flash, T dictionary card, U series chip.
  Build each once in `reels/remotion/src/components/` and reuse.
- Transitions only: hard cut on pause, punch-in 1.0->1.12, canvas slide-up (6 frames,
  ease-out), number morph, one glow flash per Reel, max one halftone wipe.
- CTA: "Comment SHEET" (free cash sheet), AUDIT (sample audit), CALC (cash gap
  calculator). Paid next step is always the Cash Leak Audit.

## AI shots (B-roll, cold opens, animated props)

Abdullah generates these himself and hands you the files; you cannot log in for him.
1. Google Vids (vids.new, Omni 2.1 Flash): up to 25 free AI videos until 31 Jan 2027.
2. Pomelli (Google Labs, free, available in Pakistan): photo -> vertical promo video,
   still -> short loop ("motion images").
3. Google Flow free credits, then Kling Standard (~$7-10/mo) only if he wants to pay.
Write him a ready-to-paste prompt (9:16, palette colours, no text, no logos) when a
script needs a shot. Check exports for watermarks before use.

## Review before delivery (required, Abdullah's workflow)

Before sending any full edit, run TWO independent reviews (parallel sub-agents, fresh eyes), then fix and re-render:
1. NORMAL VIEWER: busy Shopify founder scrolling with sound on. Hook stop-power, clarity, rushed/slow moments,
   caption breaks, ad-feel, would they comment/save/send.
2. PRO EDITOR: pacing, motion/typography, safe zones, jump cuts (before/after frames), caption phrasing,
   sound placement and levels (loudness timeline), hook and CTA.
Give them: frames every 0.25 s (4 contact sheets), cut-pair grid, timeline.txt (scenes, captions, SFX cues),
momentary loudness + waveform. Apply every MUST fix, most SHOULD fixes, then do a second quick pass yourself.
Captions are hand-set phrases (break by meaning; never split a payoff like "never yours").

## Sound design rules (Abdullah's feedback, 18 Dec 2026)

- NEVER use the sound-effects skill's bundled OGG previews or any compressed/preview SFX. Only full-quality
  WAV (44.1/48 kHz, 16/24-bit). Mixkit full WAVs: https://assets.mixkit.co/active_storage/sfx/<id>/<id>.wav
  (Mixkit SFX Free License: OK in social videos, never commit or redistribute the files).
- Fewer, deliberate sounds that follow the motion: whoosh on panel transitions, one very soft click per card,
  a riser (reversed whoosh) into ONE bass drop on the payoff line, typing on the typed CTA. No sound on every word.
- Ending CTA is full screen (no face), held ~1 s after the voice ends. Don't cram 3 scenes into the last 6 s.
- Always edit from Abdullah's ORIGINAL file (1080p HDR, Google Drive). Chat uploads arrive as 720p SDR.

## Audio pipeline (current best)

Render the Remotion video with a SILENT face video (SFX only), then mix in ffmpeg with
/tmp-style script: voice chain = highpass 80, -3.5 dB @240 Hz (mud), +2.5 dB @3.4 kHz,
+2.5 dB shelf @9 kHz, deesser 0.3, compressor 3:1 -21 dB, loudnorm -14. SFX bus: split at
150 Hz; sub band untouched (bass drops still land), upper band EQ -3 dB @3 kHz and
sidechain-compressed by the voice (threshold 0.05, ratio 4, attack 8, release 220).
Final loudnorm -14 LUFS / -1.5 dBTP, 0.3 s fade at the end.

## Grades offered (face layer only, after HDR tone-map)
NAT (natural), WARM (cinematic: warm skin, teal shadows, +contrast, vignette - most
flattering), CLEAN (bright commercial). Always offer all three as separate files.

## Seeing a reference Reel

The doc's "Reference Reel library" has links. To study one: run Apify actor
`apify~instagram-reel-scraper` via curl to api.apify.com (proxy adds auth) with
`{"username":["<reel url>"],"resultsLimit":1}`, take `videoUrl`, download it, make a
contact sheet (`ffmpeg -vf "fps=N/dur,scale=200:-2,tile=6x5"`), transcribe with Whisper.
About $0.003 per Reel; keep Apify spend low (free $5/month).

## Skills to pull in

Cut: video-editing-skill, ffmpeg. Canvas: remotion-best-practices/create/render,
gsap-core, gsap-timeline, kinetic-typography, video-motion-graphics. Captions:
remotion-captions, captions-overlay. HyperFrames route: hyperframes, motion-doctrine,
seam-craft, media-use. Grade: color-grading-finishing. Script/caption help:
reels-script, hook-writer, caption-writer, hashtag-strategy.

## Token-saving

One Reel per chat. Read only the doc section needed. Reuse committed components.
Render samples at 720p and short; render full quality once.
