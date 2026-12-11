# DugglePod studio

The root page is the invitation-only podcast studio. Producers can dictate a topic where the browser supports speech recognition, type a brief, attach a text PDF, Markdown or plain text, choose the audience, personas, tone and duration, or paste a finished two-presenter script. PDF text extraction runs in the browser. The source limit is 40,000 characters. Scanned PDFs require a text excerpt or OCR outside the app.

The owner and invited producers commission jobs. Invited listeners see only episodes shared with the family. Sharing makes the transcript, show notes and available audio accessible to signed-in family members. Private source notes stay with the producer. Family access uses the existing session and invitation system. Existing photo accounts still work at /photos.html.

## Local setup

Use the existing isolated checkout. Install Node 24, uv, Python 3.11 or newer, ffmpeg and ffprobe. The ElevenLabs MCP package also needs libportaudio and libsndfile. From the root, run:

```sh
bash scripts/podcast-local.sh setup
bash scripts/podcast-local.sh web
```

Start the renderer in another terminal with `bash scripts/podcast-local.sh runner`. It polls the Worker on port 8788. The setup creates local-only credentials in the ignored .dev.vars, preserves existing values, installs packages in .wrangler and applies additive local migrations. First-owner bootstrap follows the README. An owner can invite a listener or producer inside the studio. A local test account belongs to its isolated test database.

Store ELEVENLABS_API_KEY and OPENAI_API_KEY in the runner environment using the host's secret mechanism. Existing scripts can be auditioned with ElevenLabs alone. GPT research uses the Responses API, web search when requested, and records the actual returned source URLs. The default model is gpt-5.4, configurable with PODCAST_GPT_MODEL. Source-only mode sends the supplied material without enabling web search. Embedded documents are untrusted evidence. Producers review facts, citations and pronunciation before recording.

To offer a private pilot, pass a JSON file to `bash scripts/podcast-local.sh import /private/path/pilot.json`. Supply title, brief (a string), and turns (an array with speaker and text for each turn). Use Kit and Alex as speaker identifiers. The import goes to private R2. Real scripts, recordings, notes and tokens stay outside Git.

## Recording

The official ElevenLabs MCP server runs over stdio and produces individual MP3 takes with eleven_v3, a selected voice ID and explicit stability. Preview generation stops once the decoded takes cover two minutes or the script ends. The preview file contains at most 120 seconds of decoded audio. A take crossing the boundary is kept in full, so continuing requires no new request for its unheard tail. The studio compares the requested length with the projected runtime using the measured pace of those takes. New scripts use a provisional range until a recording is available. Every job uses an immutable script and cast after recording begins. To change either, create a revised draft.

The browser makes a separate authenticated request when the producer approves the full episode. The renderer reads the original preview checkpoint and reuses matching takes. It stops if a required preview take is missing. Keep the private cache on persistent storage. Browser playback and seeking serve private R2 audio without a provider request. Actual provider billing depends on the account and voices.

## Hosted operation

The web tier uses the repository's Cloudflare deployment workflow, a dedicated D1 database and private R2 bucket. Configure PODCAST_RUNNER_TOKEN as a private Worker secret and supply the same random credential to the runner. The provider keys belong on the runner. A reachable HTTPS Worker, owner account and one always-on Linux renderer with persistent disk are required for ongoing generation. Completed audio remains available from the Worker while the renderer is offline.

From the repository root, the renderer image builds with `docker build -t dugglepod-renderer podcast`. Run it with a persistent private volume mounted at /data, the Worker origin and /data as arguments, secrets injected by the host and a restart policy. The equivalent native command is `python podcast/runner.py https://YOUR-WORKER /private/podcast-cache`. Use one renderer per persistent cache, with the same folder on restarts. The local install and native entry point were exercised on Linux. The renderer image also built and ran its CLI as a non-root user. In the managed development network, the build used the trusted session CA for pip.

The renderer records its claim ticket before polling and retains completed outputs before upload. On process restart it can recover the same job and deliver retained output. A .pending file means submission may have reached a provider. Reconcile provider usage and retained audio before an operator clears that marker. Never retry an uncertain take automatically. Protect the runner disk and its backups like the private media bucket. Account erasure removes Worker records and hosted audio; include private runner cache and backups in operator retention policies.

## Verification

Run `npm run check`, `CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e` (or the standard Playwright Chromium on CI), and `.wrangler/podcast-venv/bin/python -m unittest discover -s podcast -p 'test_*.py'`. Automated tests use synthetic provider responses and test audio. A local pilot separately exercised the real ElevenLabs MCP server. Production hosting and live GPT research require their own verification.
