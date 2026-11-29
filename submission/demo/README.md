# Full walkthrough demo

[`QTA6_walkthrough.mp4`](QTA6_walkthrough.mp4): **163.6 seconds (2:44), 1280×720, 25 fps H.264, silent, English captions burned in**. SHA-256 `77f8a2e6736a913b5a247fa075f15dba11184ac546918452ff20d8eb0d939666`.

It shows the current build with the updated interface: the opening, the main menu, the 45-mission City Map, the Quick Demo missions D1, M2, C3 and N1 played through the real interface, three rounds of Crisis Mode, the Fault Lab tracing one error through the D1 circuit until two sentinels fire, a Bell state in the Circuit Lab and the Codex mathematics. Every frame is a real Chromium capture of the production build. Playwright drives the clicks, so this is a scripted demonstration, not a human playthrough. The footage does not claim quantum-hardware execution.

# Current gameplay trailer

[Watch online](https://emreq3.github.io/QTA6/video.html) · [MP4](QTA6_teaser.mp4) · [English SRT](QTA6_teaser.srt) · [Metadata and SHA-256](QTA6_teaser.json)

A **57.96-second, 1280×720, 25 fps H.264/AAC** trailer of the current 45-mission production build at commit `dab1df88c865f9259861a960dfb94427205492cb`. Captions are **English**; the music is the project's original menu track rendered through the existing audio laboratory, then edited as a music bed. There is no voice narration or live effects soundtrack.

All gameplay frames are real browser captures. Playwright drives the UI with a seeded showcase save to unlock screens; this is not a human playthrough or a user study. The original studio and four-scientist intro is shown in order, without changing the game's sources. Captions occupy a separate letterbox band. The footage does not claim quantum-hardware execution.

| Scene | Description |
| --- | --- |
| 0.0–14.2 s | GTU QOS GAMES — QTA6: Quantum City |
| 14.2–17.2 s | Restore a city through quantum physics. |
| 17.2–21.2 s | 6 districts · 45 missions · 8 optional operations |
| 21.2–24.2 s | Q-PHONE: your story, contacts and research log |
| 24.2–35.7 s | Circuit Workshop: build and run your quantum circuit. |
| 35.7–38.7 s | Track your goals, results and resource efficiency. |
| 38.7–42.7 s | Explore correlations. Compare quantum decoders. |
| 42.7–45.9 s | Fault Lab: follow an error through the circuit. |
| 45.9–50.9 s | Crisis Mode: manage a shared budget as noise drifts. |
| 50.9–53.9 s | Scientific concepts. Clear assumptions. Real mathematics. |
| 53.9–57.9 s | Play in your browser: emreq3.github.io/QTA6/ |

## Reproduce

Build and serve `frontend/dist`, then use Playwright with its Chromium/ffmpeg dependencies installed:

```sh
cd frontend
node e2e/record_teaser.cjs http://127.0.0.1:4173/ /tmp/qta6-teaser
npm run audio:build
QTA6_AUDIO_ONLY='{"tracks":["menu"],"sfx":[],"loops":1}' node e2e/audio_analysis.cjs /tmp/teaser-audio.json /tmp/teaser-music
cd ..
python scripts/build_teaser.py --capture /tmp/qta6-teaser/capture.json --music /tmp/teaser-music/track_menu.wav
```

The encoder needs ffmpeg/ffprobe and the DejaVu Sans font (override with `--font`). Copy the resulting MP4 into `frontend/public/media/` for the Pages player. Its content is identical to the submission copy; the game itself does not load the video.

## Archival branch recording

[`QTA6_demo.mp4`](QTA6_demo.mp4), also present in `mnoxu-features` at `50ab48d`, is retained byte-for-byte (Git blob `2c2faa5736180aaf8256f63410405169ccb8b9d6`). Its measured length is **127.96 seconds (2:08)**, 1280×720 H.264, silent; it shows an older build and is distinct from the current trailer.
