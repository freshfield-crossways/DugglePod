"""Render the first 120 seconds or continue an approved recording using cached takes."""
import argparse
import asyncio
from contextlib import AsyncExitStack
import base64
import hashlib
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import tempfile

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

MODEL = "eleven_v3"
VOICES = {"Kit": "Xb7hH8MSUJpSbSDYk0k2", "Alex": "JBFqnCBsd6RMkjVDRZzb"}
PREVIEW_SECONDS = 120


def duration(path):
    return float(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "csv=p=0", str(path)], text=True).strip())


async def take(get_session, cache, text, voice):
    params = {"text": text, "voice_id": voice, "model_id": MODEL,
              "output_format": "mp3_44100_128", "stability": 0.5}
    digest = hashlib.sha256(json.dumps(params, sort_keys=True).encode()).hexdigest()
    audio = cache / (digest + ".mp3")
    if audio.exists():
        return audio
    session = await get_session()
    claim = cache / (digest + ".pending")
    try:
        claim.touch(exist_ok=False)
    except FileExistsError:
        raise RuntimeError("An earlier take is pending or uncertain. Inspect it before retrying.")
    result = await session.call_tool("text_to_speech", params)
    if result.isError:
        # Only reveal allowlisted provider classifications.
        detail = " ".join(getattr(c, "text", "") for c in result.content).lower()
        reason = next((r for r in ("quota_exceeded", "insufficient_credits", "missing_permissions",
                                    "invalid_api_key", "voice_not_found", "model_not_found",
                                    "paid_plan_required", "permission", "401", "403", "422")
                       if r in detail), "tool error")
        raise RuntimeError("ElevenLabs rejected the take: " + reason)
    blob = next(getattr(c.resource, "blob", None) for c in result.content if c.type == "resource")
    with tempfile.NamedTemporaryFile(dir=cache, suffix=".mp3", delete=False) as tmp:
        tmp.write(base64.b64decode(blob, validate=True))
    candidate = Path(tmp.name)
    if not duration(candidate) > 0:
        raise RuntimeError("ElevenLabs returned empty audio")
    candidate.replace(audio)
    claim.unlink()
    return audio


async def render(turns, voices, cache, output, full=False, timing_path=None):
    cache.mkdir(parents=True, exist_ok=True, mode=0o700)
    # The MCP server only needs its own credential, TLS trust and proxy settings.
    keys = ("ELEVENLABS_API_KEY", "HTTPS_PROXY", "HTTP_PROXY", "ALL_PROXY", "NO_PROXY",
            "https_proxy", "http_proxy", "all_proxy", "no_proxy", "SSL_CERT_FILE", "REQUESTS_CA_BUNDLE")
    child_env = {k: os.environ[k] for k in keys if k in os.environ}
    child_env.update(ELEVENLABS_MCP_OUTPUT_MODE="resources", ELEVENLABS_MCP_BASE_PATH=str(cache.resolve()))
    params = StdioServerParameters(command=shutil.which("elevenlabs-mcp") or str(
        Path(__import__("sys").executable).parent / "elevenlabs-mcp"), env=child_env)
    manifest_hash = hashlib.sha256(json.dumps([MODEL, turns, voices], sort_keys=True).encode()).hexdigest()
    checkpoint = cache / (manifest_hash + ".preview.json")
    if full:
        if not checkpoint.exists():
            raise RuntimeError("Restore the original preview cache before rendering the remainder.")
        for name in json.loads(checkpoint.read_text()):
            if not (cache / name).is_file():
                raise RuntimeError("A preview take is missing. Restore it before continuing.")
    tracks = []
    spoken_words = 0
    with tempfile.TemporaryDirectory(dir=cache) as scratch, open(os.devnull, "w") as quiet:
        raw = Path(scratch) / "joined.pcm"
        async with AsyncExitStack() as stack:
            session = None

            async def get_session():
                nonlocal session
                if session is None:
                    if os.environ.get("PODCAST_CACHE_ONLY") == "1":
                        raise RuntimeError("This verification run only uses previously saved audio.")
                    reader, writer = await stack.enter_async_context(stdio_client(params, errlog=quiet))
                    session = await stack.enter_async_context(ClientSession(reader, writer))
                    await session.initialize()
                return session

            # Decode turns independently to remove encoder delay at every boundary.
            with raw.open("wb") as dest:
                for turn in turns:
                    audio = await take(get_session, cache, turn["text"], voices[turn["speaker"]])
                    tracks.append(audio)
                    spoken_words += len(re.sub(r"\[[^\]]+\]", "", turn["text"]).split())
                    subprocess.run(["ffmpeg", "-v", "error", "-i", str(audio), "-f", "s16le",
                                    "-ac", "1", "-ar", "44100", "-"], stdout=dest, check=True)
                    if not full and dest.tell() >= PREVIEW_SECONDS * 88200:
                        break
        recorded_ms = round(raw.stat().st_size / 88.2)
        candidate = Path(scratch) / "episode.mp3"
        cmd = ["ffmpeg", "-v", "error", "-f", "s16le", "-ar", "44100", "-ac", "1", "-i", str(raw)]
        if not full:
            cmd += ["-t", str(PREVIEW_SECONDS)]
        subprocess.run(cmd + ["-c:a", "libmp3lame", "-b:a", "128k", str(candidate)], check=True)
        output.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=output.parent, delete=False) as target:
            with candidate.open("rb") as source:
                shutil.copyfileobj(source, target)
        # Include the boundary-crossing take in both the word count and the duration.
        if timing_path is not None:
            with tempfile.NamedTemporaryFile(mode="w", dir=output.parent, delete=False) as timing:
                json.dump({"words": spoken_words, "milliseconds": recorded_ms}, timing)
            Path(timing.name).replace(timing_path)
        Path(target.name).replace(output)
    if not full:
        with tempfile.NamedTemporaryFile(mode="w", dir=cache, delete=False) as record:
            json.dump([path.name for path in tracks], record)
        Path(record.name).replace(checkpoint)
    return duration(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("manifest", type=Path)
    parser.add_argument("cache", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--full", action="store_true", help="Explicitly render the remaining paid audio")
    args = parser.parse_args()
    data = json.loads(args.manifest.read_text())
    print(asyncio.run(render(data["turns"], data["voices"], args.cache, args.output, args.full)))
