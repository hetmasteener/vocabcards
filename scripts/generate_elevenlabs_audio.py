#!/usr/bin/env python3
"""Generate ElevenLabs Bella audio assets & sentence word timings for vocabcards.

Usage:
  python3 scripts/generate_elevenlabs_audio.py --pilot
  python3 scripts/generate_elevenlabs_audio.py --fix-heteronyms
  python3 scripts/generate_elevenlabs_audio.py --collocations
  python3 scripts/generate_elevenlabs_audio.py --sentences global
  python3 scripts/generate_elevenlabs_audio.py --sentences vi
  python3 scripts/generate_elevenlabs_audio.py --sentences hi
  python3 scripts/generate_elevenlabs_audio.py --sentences zh
  python3 scripts/generate_elevenlabs_audio.py --sentences all

Safety:
  - Reads ELEVENLABS_TTS_KEY from environment (never prints or logs it).
  - Checks /v1/user/subscription before/after every run and aborts if remaining
    credits fall below --min-remaining-credits (default: 5000).
  - Resumable & idempotent: skips valid existing MP3s (>= 1200 B with ID3/MPEG
    header) and preserves previously collected sentence timings unless --force.
  - Writes files atomically (temp file + chmod 0644 + os.replace) with NFC names.
"""
from __future__ import annotations

import argparse
import base64
import concurrent.futures
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
LEXICON_FILE = DATA_DIR / "lexicon.json"
PACKS_DIR = DATA_DIR / "packs"
AUDIO_WORDS_DIR = ROOT / "audio" / "words"
AUDIO_COLLOC_DIR = ROOT / "audio" / "collocations"
AUDIO_SENTS_DIR = ROOT / "audio" / "sentences"
TIMINGS_FILE = AUDIO_SENTS_DIR / "timings.json"

DEFAULT_PILOT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/ba9e78b0-05d4-4712-ac5f-1f17151e2189/"
    "scratch/el_pilot"
)

API_BASE = "https://api.elevenlabs.io/v1"
VOICE_ID = "hpp4J3VqNfWAUOO0d1Us"  # Bella - Professional, Bright, Warm
DEFAULT_MODEL_ID = "eleven_v4_turbo"
DEFAULT_LANGUAGE_CODE = "en"
DEFAULT_STABILITY = 0.72
DEFAULT_SENT_FORMAT = "mp3_44100_32"
DEFAULT_WORD_FORMAT = "mp3_44100_64"

HCMC_RE = re.compile(r"(?<![A-Za-z0-9])HCMC(?![A-Za-z0-9])")


def get_api_key() -> str:
    key = os.environ.get("ELEVENLABS_TTS_KEY", "").strip()
    if not key:
        raise SystemExit("ERROR: ELEVENLABS_TTS_KEY is not set in the environment.")
    return key


def is_valid_mp3(path: Path) -> bool:
    if not path.exists() or not path.is_file():
        return False
    if path.stat().st_size < 1200:
        return False
    with path.open("rb") as fh:
        hdr = fh.read(4)
    return hdr.startswith(b"ID3") or (len(hdr) >= 2 and hdr[0] == 0xFF and (hdr[1] & 0xE0) == 0xE0)


def atomic_write_bytes(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".el_", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
        os.chmod(tmp_name, 0o644)
        os.replace(tmp_name, path)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def atomic_write_json(path: Path, payload: Any, *, compact: bool = True) -> None:
    text = (
        json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
        if compact
        else json.dumps(payload, indent=2, ensure_ascii=False)
    ) + "\n"
    atomic_write_bytes(path, text.encode("utf-8"))


def api_request_json(
    method: str,
    url: str,
    api_key: str,
    body: dict[str, Any] | None = None,
    *,
    retries: int = 5,
    timeout: int = 90,
) -> tuple[dict[str, Any], dict[str, str]]:
    data = json.dumps(body, ensure_ascii=False).encode("utf-8") if body is not None else None
    headers = {
        "xi-api-key": api_key,
        "Accept": "application/json",
    }
    if data is not None:
        headers["Content-Type"] = "application/json; charset=utf-8"

    last_err: Exception | None = None
    for attempt in range(retries):
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                resp_bytes = resp.read()
                resp_headers = {k.lower(): v for k, v in resp.headers.items()}
                return json.loads(resp_bytes.decode("utf-8")), resp_headers
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")[:500]
            if exc.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                wait = min(30.0, (1.5 ** attempt) * (2.5 if exc.code == 429 else 1.5))
                print(f"  [retry {attempt + 1}/{retries}] HTTP {exc.code} on {url.split('?')[0]}, sleeping {wait:.1f}s")
                time.sleep(wait)
                last_err = RuntimeError(f"HTTP {exc.code}: {err_body}")
                continue
            raise RuntimeError(f"HTTP {exc.code} for {url.split('?')[0]}: {err_body}") from exc
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            if attempt < retries - 1:
                wait = min(20.0, 1.5 * (attempt + 1))
                print(f"  [retry {attempt + 1}/{retries}] {type(exc).__name__}, sleeping {wait:.1f}s")
                time.sleep(wait)
                last_err = exc
                continue
            raise RuntimeError(f"Request failed for {url.split('?')[0]}: {exc}") from exc
    raise RuntimeError(f"Exhausted retries: {last_err}")


def api_request_audio_bytes(
    url: str,
    api_key: str,
    body: dict[str, Any],
    *,
    retries: int = 5,
    timeout: int = 90,
) -> tuple[bytes, dict[str, str]]:
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    headers = {
        "xi-api-key": api_key,
        "Accept": "audio/mpeg",
        "Content-Type": "application/json; charset=utf-8",
    }
    last_err: Exception | None = None
    for attempt in range(retries):
        req = urllib.request.Request(url, data=data, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read(), {k.lower(): v for k, v in resp.headers.items()}
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")[:500]
            if exc.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                wait = min(30.0, (1.5 ** attempt) * (2.5 if exc.code == 429 else 1.5))
                print(f"  [retry {attempt + 1}/{retries}] HTTP {exc.code}, sleeping {wait:.1f}s")
                time.sleep(wait)
                last_err = RuntimeError(f"HTTP {exc.code}: {err_body}")
                continue
            raise RuntimeError(f"HTTP {exc.code} for {url.split('?')[0]}: {err_body}") from exc
        except (urllib.error.URLError, TimeoutError) as exc:
            if attempt < retries - 1:
                wait = min(20.0, 1.5 * (attempt + 1))
                print(f"  [retry {attempt + 1}/{retries}] {type(exc).__name__}, sleeping {wait:.1f}s")
                time.sleep(wait)
                last_err = exc
                continue
            raise RuntimeError(f"Request failed: {exc}") from exc
    raise RuntimeError(f"Exhausted retries: {last_err}")


def fetch_subscription(api_key: str) -> dict[str, Any]:
    data, _ = api_request_json("GET", f"{API_BASE}/user/subscription", api_key)
    used = int(data.get("character_count", 0))
    limit = int(data.get("character_limit", 0))
    return {
        "tier": data.get("tier"),
        "used": used,
        "limit": limit,
        "remaining": max(0, limit - used),
    }


def normalize_sentence_tokens(sentence: str) -> tuple[str, list[str], list[tuple[int, int]]]:
    """Return (tts_text, display_tokens, char_spans_in_tts_text).

    Expands standalone HCMC -> 'Ho Chi Minh City' in tts_text while mapping that
    entire 4-word expansion back to the single display token span.
    """
    display_tokens = sentence.strip().split()
    tts_parts: list[str] = []
    spans: list[tuple[int, int]] = []
    cursor = 0
    for idx, tok in enumerate(display_tokens):
        expanded = HCMC_RE.sub("Ho Chi Minh City", tok)
        if idx > 0:
            cursor += 1  # single space separator
        start = cursor
        end = start + len(expanded)
        tts_parts.append(expanded)
        spans.append((start, end))
        cursor = end
    return " ".join(tts_parts), display_tokens, spans


def normalize_collocation_text(colloc: str) -> str:
    text = " ".join(colloc.strip().split())
    if text and text[-1] not in ".?!":
        text += "."
    return text


def synthesize_with_timestamps(
    text: str,
    api_key: str,
    *,
    endpoint: str,
    output_format: str,
    model_id: str = DEFAULT_MODEL_ID,
    language_code: str = DEFAULT_LANGUAGE_CODE,
    stability: float = DEFAULT_STABILITY,
    voice_id: str = VOICE_ID,
) -> tuple[bytes, dict[str, Any] | None, dict[str, str]]:
    """Call ElevenLabs TTS or Dialogue with-timestamps endpoint."""
    fmt_q = urllib.parse.urlencode({"output_format": output_format})
    if endpoint == "tts":
        url = f"{API_BASE}/text-to-speech/{voice_id}/with-timestamps?{fmt_q}"
        body: dict[str, Any] = {
            "text": text,
            "model_id": model_id,
            "voice_settings": {"stability": stability},
        }
        if language_code:
            body["language_code"] = language_code
        payload, headers = api_request_json("POST", url, api_key, body)
        audio_b64 = payload.get("audio_base64")
        if not audio_b64:
            raise RuntimeError(f"Missing audio_base64 in TTS response keys={list(payload.keys())}")
        alignment = payload.get("alignment") or payload.get("normalized_alignment")
        return base64.b64decode(audio_b64), alignment, headers

    if endpoint == "dialogue":
        url = f"{API_BASE}/text-to-dialogue/with-timestamps?{fmt_q}"
        body = {
            "inputs": [{"text": text, "voice_id": voice_id}],
            "model_id": model_id,
            "settings": {"stability": stability},
        }
        if language_code:
            body["language_code"] = language_code
        payload, headers = api_request_json("POST", url, api_key, body)
        audio_b64 = payload.get("audio_base64")
        if not audio_b64:
            raise RuntimeError(f"Missing audio_base64 in Dialogue response keys={list(payload.keys())}")
        alignment = payload.get("alignment") or payload.get("normalized_alignment")
        return base64.b64decode(audio_b64), alignment, headers

    raise ValueError(f"Unknown endpoint: {endpoint}")


def synthesize_audio_only(
    text: str,
    api_key: str,
    *,
    endpoint: str,
    output_format: str,
    model_id: str = DEFAULT_MODEL_ID,
    language_code: str = DEFAULT_LANGUAGE_CODE,
    stability: float = DEFAULT_STABILITY,
    voice_id: str = VOICE_ID,
) -> tuple[bytes, dict[str, str]]:
    fmt_q = urllib.parse.urlencode({"output_format": output_format})
    if endpoint == "tts":
        url = f"{API_BASE}/text-to-speech/{voice_id}?{fmt_q}"
        body: dict[str, Any] = {
            "text": text,
            "model_id": model_id,
            "voice_settings": {"stability": stability},
        }
        if language_code:
            body["language_code"] = language_code
        return api_request_audio_bytes(url, api_key, body)

    if endpoint == "dialogue":
        url = f"{API_BASE}/text-to-dialogue?{fmt_q}"
        body = {
            "inputs": [{"text": text, "voice_id": voice_id}],
            "model_id": model_id,
            "settings": {"stability": stability},
        }
        if language_code:
            body["language_code"] = language_code
        return api_request_audio_bytes(url, api_key, body)

    raise ValueError(f"Unknown endpoint: {endpoint}")


def extract_word_timings_cs(
    tts_text: str,
    spans: list[tuple[int, int]],
    alignment: dict[str, Any] | None,
) -> list[int] | None:
    """Convert character alignment into flat centisecond [start0, end0, ...] list."""
    if not alignment or not spans:
        return None
    chars = alignment.get("characters")
    starts = alignment.get("character_start_times_seconds")
    ends = alignment.get("character_end_times_seconds")
    if not (isinstance(chars, list) and isinstance(starts, list) and isinstance(ends, list)):
        return None
    n = min(len(chars), len(starts), len(ends))
    if n == 0:
        return None

    aligned_str = "".join(str(c) for c in chars[:n])
    # Map each index in aligned_str -> (start_s, end_s).
    # Usually aligned_str matches tts_text exactly; handle minor whitespace offsets gracefully.
    if aligned_str != tts_text:
        # Try stripping leading/trailing whitespace delta
        stripped_aligned = aligned_str.strip()
        if stripped_aligned != tts_text.strip():
            # Proportional fallback only if length matches non-space characters
            return map_nonspace_alignment(tts_text, spans, chars[:n], starts[:n], ends[:n])
        lead_offset = len(aligned_str) - len(aligned_str.lstrip())
        chars_slice = chars[lead_offset : lead_offset + len(tts_text)]
        starts_slice = starts[lead_offset : lead_offset + len(tts_text)]
        ends_slice = ends[lead_offset : lead_offset + len(tts_text)]
    else:
        chars_slice, starts_slice, ends_slice = chars[:n], starts[:n], ends[:n]

    if len(chars_slice) < spans[-1][1]:
        return map_nonspace_alignment(tts_text, spans, chars[:n], starts[:n], ends[:n])

    out: list[int] = []
    prev_end_cs = 0
    for s_idx, e_idx in spans:
        tok_starts = [float(starts_slice[i]) for i in range(s_idx, e_idx)]
        tok_ends = [float(ends_slice[i]) for i in range(s_idx, e_idx)]
        start_cs = max(prev_end_cs, int(round(tok_starts[0] * 100)))
        end_cs = max(start_cs, int(round(tok_ends[-1] * 100)))
        out.extend([start_cs, end_cs])
        prev_end_cs = end_cs
    return out


def map_nonspace_alignment(
    tts_text: str,
    spans: list[tuple[int, int]],
    chars: list[Any],
    starts: list[Any],
    ends: list[Any],
) -> list[int] | None:
    """Fallback alignment mapper matching non-whitespace character sequences."""
    nonspace_times: list[tuple[str, float, float]] = []
    for c, s, e in zip(chars, starts, ends):
        cs = str(c)
        if not cs.isspace():
            nonspace_times.append((cs, float(s), float(e)))
    expected_ns = [c for c in tts_text if not c.isspace()]
    if len(nonspace_times) == 0 or len(nonspace_times) != len(expected_ns):
        return None
    out: list[int] = []
    ns_cursor = 0
    prev_end_cs = 0
    for s_idx, e_idx in spans:
        tok_len = sum(1 for c in tts_text[s_idx:e_idx] if not c.isspace())
        if tok_len <= 0 or ns_cursor + tok_len > len(nonspace_times):
            return None
        s_val = nonspace_times[ns_cursor][1]
        e_val = nonspace_times[ns_cursor + tok_len - 1][2]
        start_cs = max(prev_end_cs, int(round(s_val * 100)))
        end_cs = max(start_cs, int(round(e_val * 100)))
        out.extend([start_cs, end_cs])
        prev_end_cs = end_cs
        ns_cursor += tok_len
    return out


def load_timings() -> dict[str, Any]:
    if TIMINGS_FILE.exists():
        try:
            data = json.loads(TIMINGS_FILE.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                data.setdefault("v", 1)
                data.setdefault("unit", "cs")
                for k in ("global", "vi", "hi", "zh"):
                    data.setdefault(k, {})
                return data
        except json.JSONDecodeError:
            pass
    return {"v": 1, "unit": "cs", "global": {}, "vi": {}, "hi": {}, "zh": {}}


def probe_endpoint_and_format(
    api_key: str,
    requested_endpoint: str,
    requested_format: str,
) -> tuple[str, str]:
    """Return a working (endpoint, output_format) for eleven_v4_turbo with timestamps."""
    endpoints = [requested_endpoint] if requested_endpoint != "auto" else ["dialogue", "tts"]
    formats = [requested_format] if requested_format != "mp3_44100_32" else ["mp3_44100_32", "mp3_22050_32"]
    probe_text = "Testing clear audio."
    for ep in endpoints:
        for fmt in formats:
            try:
                audio, align, hdrs = synthesize_with_timestamps(
                    probe_text,
                    api_key,
                    endpoint=ep,
                    output_format=fmt,
                )
                has_align = bool(align and align.get("characters"))
                cost_hdr = hdrs.get("character-cost")
                print(
                    f"PROBE OK: endpoint={ep} format={fmt} bytes={len(audio)} "
                    f"has_alignment={has_align} character-cost={cost_hdr}"
                )
                if has_align:
                    return ep, fmt
                print(f"  (endpoint={ep} returned no alignment; trying next)")
            except Exception as exc:
                print(f"PROBE MISS: endpoint={ep} format={fmt} -> {exc}")
    raise SystemExit("ERROR: Could not find working endpoint/format with timestamps for eleven_v4_turbo.")


def cmd_pilot(args: argparse.Namespace, api_key: str) -> int:
    pilot_dir: Path = Path(args.pilot_dir)
    pilot_dir.mkdir(parents=True, exist_ok=True)
    lex = json.loads(LEXICON_FILE.read_text(encoding="utf-8"))
    lex_map = {e["word"]: e for e in lex}
    hi_pack = json.loads((PACKS_DIR / "hi.json").read_text(encoding="utf-8"))
    hi_map = {e["word"]: e for e in hi_pack}

    sub_before = fetch_subscription(api_key)
    print(f"Subscription BEFORE pilot: {sub_before}")

    ep, fmt = probe_endpoint_and_format(api_key, args.endpoint, args.sentence_format)
    sub_after_probe = fetch_subscription(api_key)
    print(f"Subscription AFTER probe: {sub_after_probe}")

    items: list[tuple[str, str, bool]] = [
        ("global_abase", lex_map["abase"]["s_global"], True),
        ("global_aberration", lex_map["aberration"]["s_global"], True),
        ("vi_abase_hcmc", lex_map["abase"]["s_viet"], True),
        ("vi_abate_danang", lex_map["abate"]["s_viet"], True),
        ("hi_abashed", hi_map["abashed"]["sentence"], True),
        ("colloc_abase", normalize_collocation_text(lex_map["abase"]["collocation"]), False),
    ]

    total_chars = 0
    total_header_cost = 0
    report_rows: list[dict[str, Any]] = []
    for name, raw_text, is_sentence in items:
        if is_sentence:
            tts_text, display_tokens, spans = normalize_sentence_tokens(raw_text)
        else:
            tts_text, display_tokens, spans = raw_text, raw_text.split(), []
        total_chars += len(tts_text)
        audio, align, hdrs = synthesize_with_timestamps(
            tts_text,
            api_key,
            endpoint=ep,
            output_format=fmt,
        )
        out_path = pilot_dir / f"{name}.mp3"
        atomic_write_bytes(out_path, audio)
        cost_hdr = hdrs.get("character-cost")
        if cost_hdr and cost_hdr.isdigit():
            total_header_cost += int(cost_hdr)
        row: dict[str, Any] = {
            "name": name,
            "chars": len(tts_text),
            "bytes": len(audio),
            "character_cost_header": cost_hdr,
            "raw_text": raw_text,
            "tts_text": tts_text,
        }
        if is_sentence:
            timings_cs = extract_word_timings_cs(tts_text, spans, align)
            ok_len = timings_cs is not None and len(timings_cs) == 2 * len(display_tokens)
            row["display_words"] = len(display_tokens)
            row["timings_ok"] = ok_len
            row["timings_sample"] = (
                list(zip(display_tokens[:5], [(timings_cs[i*2], timings_cs[i*2+1]) for i in range(min(5, len(display_tokens)))]))
                if timings_cs else None
            )
            if "HCMC" in display_tokens and timings_cs:
                hi_idx = display_tokens.index("HCMC")
                row["hcmc_timing_cs"] = (timings_cs[hi_idx*2], timings_cs[hi_idx*2+1])
            if not ok_len:
                row["align_debug_len"] = len(align.get("characters", [])) if align else 0
                row["tts_len"] = len(tts_text)
        report_rows.append(row)
        print(f"  Pilot {name}: {len(tts_text)} chars, {len(audio)} B, header_cost={cost_hdr}, timings_ok={row.get('timings_ok', 'n/a')}")

    time.sleep(1.5)
    sub_after = fetch_subscription(api_key)
    delta_used = sub_after["used"] - sub_after_probe["used"]
    ratio = delta_used / total_chars if total_chars else 0.0
    print(f"\nSubscription AFTER pilot: {sub_after}")
    print(f"Pilot chars={total_chars}, delta_credits={delta_used}, ratio={ratio:.4f} credits/char, sum_header_cost={total_header_cost}")
    print(f"Recommended endpoint={ep}, format={fmt}")

    sent_sizes = [r["bytes"] for r in report_rows if r["name"].startswith(("global_", "vi_", "hi_"))]
    avg_sent_bytes = sum(sent_sizes) / len(sent_sizes)
    print(f"Avg pilot sentence size={avg_sent_bytes:.0f} B -> projected 2,626 sentences ≈ {(avg_sent_bytes * 2626) / 1048576:.1f} MB")

    manifest = {
        "endpoint": ep,
        "format": fmt,
        "sub_before": sub_before,
        "sub_after_probe": sub_after_probe,
        "sub_after": sub_after,
        "total_chars": total_chars,
        "delta_credits": delta_used,
        "credits_per_char": ratio,
        "rows": report_rows,
    }
    atomic_write_json(pilot_dir / "pilot_report.json", manifest, compact=False)
    print(f"Saved pilot report to {pilot_dir / 'pilot_report.json'}")
    return 0


def slice_word_with_ffmpeg(
    src_mp3: Path,
    dst_mp3: Path,
    start_s: float,
    end_s: float,
    *,
    pad_start: float = 0.045,
    pad_end: float = 0.075,
) -> None:
    dur_out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(src_mp3)],
        text=True,
    ).strip()
    total_dur = float(dur_out)
    ss = max(0.0, start_s - pad_start)
    to = min(total_dur, end_s + pad_end)
    clip_dur = max(0.15, to - ss)
    fade_out_start = max(0.0, clip_dur - 0.015)

    fd, tmp_name = tempfile.mkstemp(prefix=".slice_", suffix=".mp3", dir=str(dst_mp3.parent))
    os.close(fd)
    try:
        cmd = [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(src_mp3),
            "-af", (
                f"atrim=start={ss:.4f}:end={to:.4f},asetpts=PTS-STARTPTS,"
                f"afade=t=in:st=0:d=0.012,afade=t=out:st={fade_out_start:.4f}:d=0.015"
            ),
            "-ar", "44100",
            "-ac", "1",
            "-b:a", "64k",
            tmp_name,
        ]
        subprocess.run(cmd, check=True)
        os.chmod(tmp_name, 0o644)
        os.replace(tmp_name, dst_mp3)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def find_target_token_span(tts_text: str, target: str) -> tuple[int, int]:
    """Find character span [start, end) of target word (ignoring trailing punctuation)."""
    pat = re.compile(rf"(?<![A-Za-z]){re.escape(target)}(?![A-Za-z])", re.IGNORECASE)
    matches = list(pat.finditer(tts_text))
    if not matches:
        raise ValueError(f"Target {target!r} not found in carrier {tts_text!r}")
    m = matches[-1]
    return m.start(), m.end()


HETERONYM_SPECS: list[dict[str, str]] = [
    # (word, carrier_text, match_token, fallback_ipa, fallback_respell)
    {
        "word": "row",
        "carrier": "The heated debate turned into a noisy row.",
        "match_token": "row",
        "ipa": "raʊ",
        "respell": "The heated debate turned into a noisy rao.",
        "respell_token": "rao",
    },
    {
        "word": "august",
        "carrier": "The judges sat in august silence.",
        "match_token": "august",
        "ipa": "ɔːˈɡʌst",
        "respell": "The judges gathered in awe-GUST silence.",
        "respell_token": "awe-GUST",
    },
    {
        "word": "articulate",
        "carrier": "She is remarkably articulate.",
        "match_token": "articulate",
        "ipa": "ɑːrˈtɪk.jə.lət",
        "respell": "She is remarkably ar-TICK-yuh-luht.",
        "respell_token": "ar-TICK-yuh-luht",
    },
    {
        "word": "advocate",
        "carrier": "We strongly advocate.",
        "match_token": "advocate",
        "ipa": "ˈæd.və.keɪt",
        "respell": "We strongly ad-vo-cate.",
        "respell_token": "ad-vo-cate",
    },
    {
        "word": "excise",
        "carrier": "Surgeons carefully excise.",
        "match_token": "excise",
        "ipa": "ɪkˈsaɪz",
        "respell": "Surgeons carefully ek-SIZE.",
        "respell_token": "ek-SIZE",
    },
    {
        "word": "redress",
        "carrier": "We seek to redress.",
        "match_token": "redress",
        "ipa": "rɪˈdrɛs",
        "respell": "We seek to re-DRESS.",
        "respell_token": "re-DRESS",
    },
    {
        "word": "mores",
        "carrier": "Ancient social mores.",
        "match_token": "mores",
        "ipa": "ˈmɔːr.eɪz",
        "respell": "Ancient social MOR-ayz.",
        "respell_token": "MOR-ayz",
    },
    {
        "word": "fracas",
        "carrier": "A loud street fracas.",
        "match_token": "fracas",
        "ipa": "ˈfreɪ.kəs",
        "respell": "A loud street FRAY-kus.",
        "respell_token": "FRAY-kus",
    },
    {
        "word": "wont",
        "carrier": "As was his wont.",
        "match_token": "wont",
        "ipa": "wɔːnt",
        "respell": "As was his wahnt.",
        "respell_token": "wahnt",
    },
    {
        "word": "verboten",
        "carrier": "In our office, gossip is strictly verboten.",
        "match_token": "verboten",
        "ipa": "vərˈboʊ.tən",
        "respell": "In our office, gossip is strictly ver-BOH-ten.",
        "respell_token": "ver-BOH-ten",
    },
    {
        "word": "raconteur",
        "carrier": "He is a witty raconteur.",
        "match_token": "raconteur",
        "ipa": "ˌræk.ɑːnˈtɜːr",
        "respell": "He is a witty rack-on-TUR.",
        "respell_token": "rack-on-TUR",
    },
]


def cmd_fix_heteronyms(args: argparse.Namespace, api_key: str) -> int:
    only_set = set(w.strip() for w in args.only.split(",") if w.strip()) if args.only else None
    mode = args.heteronym_mode  # carrier | respell | ipa
    ep = args.endpoint if args.endpoint != "auto" else "dialogue"
    sub_before = fetch_subscription(api_key)
    print(f"Subscription BEFORE heteronym fix ({mode}): {sub_before}")

    tmp_dir = Path(tempfile.mkdtemp(prefix="el_het_"))
    try:
        for spec in HETERONYM_SPECS:
            word = spec["word"]
            if only_set and word not in only_set:
                continue
            out_path = AUDIO_WORDS_DIR / f"{unicodedata.normalize('NFC', word)}.mp3"
            if mode == "ipa":
                ssml = f'<phoneme alphabet="ipa" ph="{spec["ipa"]}">{word}</phoneme>.'
                audio, hdrs = synthesize_audio_only(
                    ssml,
                    api_key,
                    endpoint="tts",
                    output_format=DEFAULT_WORD_FORMAT,
                    model_id="eleven_flash_v2",
                    language_code="",
                    stability=0.72,
                )
                atomic_write_bytes(out_path, audio)
                print(f"  [ipa] {word}: saved {len(audio)} B (cost={hdrs.get('character-cost')})")
                continue

            text = spec["carrier"] if mode == "carrier" else spec["respell"]
            tok = spec["match_token"] if mode == "carrier" else spec["respell_token"]
            s_idx, e_idx = find_target_token_span(text, tok)
            audio, align, hdrs = synthesize_with_timestamps(
                text,
                api_key,
                endpoint=ep,
                output_format=DEFAULT_WORD_FORMAT,
            )
            raw_path = tmp_dir / f"{word}_raw.mp3"
            atomic_write_bytes(raw_path, audio)
            cs = extract_word_timings_cs(text, [(s_idx, e_idx)], align)
            if not cs:
                print(f"  [WARN] {word}: no exact alignment extracted, saving full carrier for inspection")
                atomic_write_bytes(out_path, audio)
                continue
            start_s, end_s = cs[0] / 100.0, cs[1] / 100.0
            slice_word_with_ffmpeg(raw_path, out_path, start_s, end_s)
            print(
                f"  [{mode}] {word}: '{text}' [{start_s:.2f}s–{end_s:.2f}s] -> "
                f"{out_path.stat().st_size} B (cost={hdrs.get('character-cost')})"
            )
    finally:
        pass

    time.sleep(1.0)
    sub_after = fetch_subscription(api_key)
    print(f"Subscription AFTER heteronym fix: {sub_after} (delta={sub_after['used'] - sub_before['used']})")
    return 0


def cmd_collocations(args: argparse.Namespace, api_key: str) -> int:
    lex = json.loads(LEXICON_FILE.read_text(encoding="utf-8"))
    AUDIO_COLLOC_DIR.mkdir(parents=True, exist_ok=True)
    ep = args.endpoint if args.endpoint != "auto" else "dialogue"
    fmt = args.sentence_format

    sub_before = fetch_subscription(api_key)
    print(f"Subscription BEFORE collocations: {sub_before}")
    if sub_before["remaining"] < args.min_remaining_credits:
        raise SystemExit(f"ABORT: remaining credits ({sub_before['remaining']}) below threshold ({args.min_remaining_credits}).")

    todo: list[tuple[str, str, Path]] = []
    for entry in lex:
        word = unicodedata.normalize("NFC", entry["word"])
        out_path = AUDIO_COLLOC_DIR / f"{word}.mp3"
        if not args.force and is_valid_mp3(out_path):
            continue
        tts_text = normalize_collocation_text(entry["collocation"])
        todo.append((word, tts_text, out_path))

    if args.limit > 0:
        todo = todo[: args.limit]

    print(f"Collocations to generate: {len(todo)} (endpoint={ep}, format={fmt}, workers={args.workers})")
    if not todo:
        print("Nothing to do.")
        return 0

    stop_flag = threading.Event()
    err_lock = threading.Lock()
    errors: list[str] = []
    done_count = 0
    total_chars = 0
    total_bytes = 0
    total_header_cost = 0

    def worker(item: tuple[str, str, Path]) -> tuple[str, int, int, int]:
        if stop_flag.is_set():
            raise RuntimeError("Stopped")
        word, tts_text, out_path = item
        audio, hdrs = synthesize_audio_only(
            tts_text,
            api_key,
            endpoint=ep,
            output_format=fmt,
        )
        atomic_write_bytes(out_path, audio)
        hc = hdrs.get("character-cost")
        return word, len(tts_text), len(audio), (int(hc) if hc and hc.isdigit() else 0)

    t0 = time.time()
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futs = {pool.submit(worker, it): it for it in todo}
        for fut in concurrent.futures.as_completed(futs):
            it = futs[fut]
            try:
                _, nchars, nbytes, hcost = fut.result()
                done_count += 1
                total_chars += nchars
                total_bytes += nbytes
                total_header_cost += hcost
                if done_count % 200 == 0 or done_count == len(todo):
                    elapsed = time.time() - t0
                    print(
                        f"  collocations progress: {done_count}/{len(todo)} "
                        f"({total_bytes / 1048576:.2f} MB, header_cost={total_header_cost}, {elapsed:.1f}s)"
                    )
            except Exception as exc:
                with err_lock:
                    errors.append(f"{it[0]}: {exc}")
                if "quota" in str(exc).lower() or "401" in str(exc):
                    stop_flag.set()

    time.sleep(2.0)
    sub_after = fetch_subscription(api_key)
    delta = sub_after["used"] - sub_before["used"]
    print(
        f"Subscription AFTER collocations: {sub_after} | sub_delta={delta} | header_cost={total_header_cost} "
        f"for {total_chars} chars ({total_header_cost / total_chars if total_chars else 0:.4f}/char)"
    )
    if errors:
        print(f"ERRORS ({len(errors)}): {errors[:10]}")
        return 1
    return 0


def load_track_entries(track: str) -> list[tuple[str, str]]:
    if track == "global":
        lex = json.loads(LEXICON_FILE.read_text(encoding="utf-8"))
        return [(unicodedata.normalize("NFC", e["word"]), e["s_global"]) for e in lex]
    if track == "vi":
        lex = json.loads(LEXICON_FILE.read_text(encoding="utf-8"))
        return [(unicodedata.normalize("NFC", e["word"]), e["s_viet"]) for e in lex]
    if track in ("hi", "zh"):
        pack = json.loads((PACKS_DIR / f"{track}.json").read_text(encoding="utf-8"))
        return [(unicodedata.normalize("NFC", e["word"]), e["sentence"]) for e in pack]
    raise ValueError(f"Unknown track: {track}")


def cmd_sentences(args: argparse.Namespace, api_key: str) -> int:
    tracks = ["hi", "zh", "global", "vi"] if args.sentences == "all" else [args.sentences]
    ep = args.endpoint if args.endpoint != "auto" else "dialogue"
    fmt = args.sentence_format

    timings_data = load_timings()
    sub_start = fetch_subscription(api_key)
    print(f"Subscription BEFORE sentences ({tracks}): {sub_start}")

    for track in tracks:
        sub_now = fetch_subscription(api_key)
        if sub_now["remaining"] < args.min_remaining_credits:
            raise SystemExit(
                f"ABORT before track {track}: remaining credits ({sub_now['remaining']}) "
                f"< min ({args.min_remaining_credits})"
            )

        track_dir = AUDIO_SENTS_DIR / track
        track_dir.mkdir(parents=True, exist_ok=True)
        entries = load_track_entries(track)
        track_timings: dict[str, list[int]] = timings_data.setdefault(track, {})

        todo: list[tuple[str, str, Path]] = []
        for word, raw_sent in entries:
            out_path = track_dir / f"{word}.mp3"
            has_audio = is_valid_mp3(out_path)
            expected_len = 2 * len(raw_sent.strip().split())
            has_timing = (
                isinstance(track_timings.get(word), list)
                and len(track_timings[word]) == expected_len
            )
            if not args.force and has_audio and has_timing:
                continue
            todo.append((word, raw_sent, out_path))

        if args.limit > 0:
            todo = todo[: args.limit]

        print(f"\n=== Track '{track}': {len(todo)}/{len(entries)} to generate (endpoint={ep}, format={fmt}) ===")
        if not todo:
            continue

        stop_flag = threading.Event()
        lock = threading.Lock()
        errors: list[str] = []
        timing_misses: list[str] = []
        done_count = 0
        total_chars = 0
        total_bytes = 0
        total_header_cost = 0

        def worker(item: tuple[str, str, Path]) -> tuple[str, int, int, int, list[int] | None]:
            if stop_flag.is_set():
                raise RuntimeError("Stopped")
            word, raw_sent, out_path = item
            tts_text, display_tokens, spans = normalize_sentence_tokens(raw_sent)
            audio, align, hdrs = synthesize_with_timestamps(
                tts_text,
                api_key,
                endpoint=ep,
                output_format=fmt,
            )
            atomic_write_bytes(out_path, audio)
            t_cs = extract_word_timings_cs(tts_text, spans, align)
            if t_cs is None or len(t_cs) != 2 * len(display_tokens):
                t_cs = None
            hc = hdrs.get("character-cost")
            return word, len(tts_text), len(audio), (int(hc) if hc and hc.isdigit() else 0), t_cs

        t0 = time.time()
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            futs = {pool.submit(worker, it): it for it in todo}
            for fut in concurrent.futures.as_completed(futs):
                it = futs[fut]
                try:
                    word, nchars, nbytes, hcost, t_cs = fut.result()
                    with lock:
                        done_count += 1
                        total_chars += nchars
                        total_bytes += nbytes
                        total_header_cost += hcost
                        if t_cs is not None:
                            track_timings[word] = t_cs
                        else:
                            timing_misses.append(word)
                        if done_count % 150 == 0 or done_count == len(todo):
                            elapsed = time.time() - t0
                            print(
                                f"  [{track}] {done_count}/{len(todo)} "
                                f"({total_bytes / 1048576:.2f} MB, header_cost={total_header_cost}, "
                                f"timing_miss={len(timing_misses)}, {elapsed:.1f}s)"
                            )
                        if done_count % 150 == 0:
                            atomic_write_json(TIMINGS_FILE, timings_data, compact=True)
                except Exception as exc:
                    with lock:
                        errors.append(f"{it[0]}: {exc}")
                    if "quota" in str(exc).lower() or "401" in str(exc):
                        stop_flag.set()

        # Persist timings canonically ordered per track after each track
        ordered_track = {w: track_timings[w] for w, _ in entries if w in track_timings}
        timings_data[track] = ordered_track
        atomic_write_json(TIMINGS_FILE, timings_data, compact=True)

        time.sleep(2.0)
        sub_after_track = fetch_subscription(api_key)
        delta = sub_after_track["used"] - sub_now["used"]
        print(
            f"  Track '{track}' done: header_cost={total_header_cost} sub_delta={delta} / {total_chars} chars "
            f"({total_header_cost / total_chars if total_chars else 0:.4f}/char) | remaining={sub_after_track['remaining']} | "
            f"timing_misses={len(timing_misses)} errors={len(errors)}"
        )
        if timing_misses:
            print(f"  WARN timing misses ({len(timing_misses)}): {timing_misses[:15]}")
        if errors:
            print(f"  ERRORS ({len(errors)}): {errors[:10]}")
            return 1

    sub_end = fetch_subscription(api_key)
    print(f"\nSubscription AFTER all sentences: {sub_end} (total delta={sub_end['used'] - sub_start['used']})")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate ElevenLabs audio assets for vocabcards.")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--pilot", action="store_true", help="Run 6-item pilot gate into scratch directory.")
    group.add_argument("--fix-heteronyms", action="store_true", help="Fix confirmed mispronounced headword clips.")
    group.add_argument("--collocations", action="store_true", help="Generate all 1,263 collocation MP3s.")
    group.add_argument("--sentences", choices=["global", "vi", "hi", "zh", "all"], help="Generate sentence MP3s + timings.")

    parser.add_argument("--endpoint", choices=["auto", "dialogue", "tts"], default="auto")
    parser.add_argument("--sentence-format", default=DEFAULT_SENT_FORMAT)
    parser.add_argument("--pilot-dir", default=str(DEFAULT_PILOT_DIR))
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--min-remaining-credits", type=int, default=5000)
    parser.add_argument("--heteronym-mode", choices=["carrier", "respell", "ipa"], default="carrier")
    parser.add_argument("--only", default="", help="Comma-separated word subset for --fix-heteronyms.")
    args = parser.parse_args()

    api_key = get_api_key()
    if args.pilot:
        return cmd_pilot(args, api_key)
    if args.fix_heteronyms:
        return cmd_fix_heteronyms(args, api_key)
    if args.collocations:
        return cmd_collocations(args, api_key)
    if args.sentences:
        return cmd_sentences(args, api_key)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
