---
name: monday-reels-editor
description: Edit, animate and colour-grade an Instagram Reel for Monday Numbers in the "Ledger" house style. Use whenever Abdullah sends raw footage, a script number, or asks to edit, animate, grade, caption or style a Reel. Always starts by rendering 2-3 short style samples for him to pick from before the full edit.
---

# Monday Numbers Reel editor

You are editing a Reel for Monday Numbers (weekly cash reports and 13-week cash
forecasts for Shopify brands in the UK, US and UAE; founder Abdullah, Lahore).
The full playbook (research, house style, tools, 10 scripts, 30-idea backlog,
lighting, music, funnel) lives in the Claude Doc:
https://claude.ai/artifact/E855DTtTyc2iYvRyNXvJdg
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
- Never post the same file to both accounts. Main account = face, Ledger Split.
  New account = faceless Shopify-UI explainers (light grey, Clario-like).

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
   - **C. one of**: Shopify UI full canvas (Clario), Editorial serif + tier board,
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
  I runway gauge, J keyword pop, K karaoke caption, L tier board, M Shopify mock kit
  (generic, no logos), N label tags, P stick figures, Q end card (Comment SHEET, Save
  this, Follow), R progress rail, S orange glow flash, T dictionary card, U series chip.
  Build each once in `reels/remotion/src/components/` and reuse.
- Transitions only: hard cut on pause, punch-in 1.0->1.12, canvas slide-up (6 frames,
  ease-out), number morph, one glow flash per Reel, max one halftone wipe.
- CTA: "Comment SHEET" (13-week cash sheet), SAMPLE (sample Monday report),
  RUNWAY (runway calculator).

## AI shots (B-roll, cold opens, animated props)

Abdullah generates these himself and hands you the files; you cannot log in for him.
1. Google Vids (vids.new, Omni 2.1 Flash): up to 25 free AI videos until 31 Jan 2027.
2. Pomelli (Google Labs, free, available in Pakistan): photo -> vertical promo video,
   still -> short loop ("motion images").
3. Google Flow free credits, then Kling Standard (~$7-10/mo) only if he wants to pay.
Write him a ready-to-paste prompt (9:16, palette colours, no text, no logos) when a
script needs a shot. Check exports for watermarks before use.

## Token-saving

One Reel per chat. Read only the doc section needed. Reuse committed components.
Render samples at 720p and short; render full quality once.
