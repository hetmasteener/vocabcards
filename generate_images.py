#!/usr/bin/env python3
"""Generate one image per word using Gemini 3.1 Flash Image → images/*.png
Run after fetch_definitions.py so prompts can include definitions.

Cost estimate: ~$0.067/image × 1262 words ≈ $85 total
Rate: 5 req/min (12s delay) → ~4 hours for full run
Resumable: skips words that already have a .png
"""
import os
import sys
import json
import re
import time
import base64
import io
import threading
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

API_KEY = os.environ.get('GEMINI_API_KEY', '')
WORDS_FILE  = Path(__file__).parent / 'words.txt'
DEFS_FILE   = Path(__file__).parent / 'definitions.js'
IMAGES_DIR  = Path(__file__).parent / 'images'
MODEL    = 'gemini-3.1-flash-image-preview'
ENDPOINT = (
    f'https://generativelanguage.googleapis.com/v1beta/'
    f'models/{MODEL}:generateContent'
)
WORKERS     = 10
DELAY_SEC   = 1.2  # stagger submissions; retries handle actual rate limits
_print_lock = threading.Lock()


def load_definitions():
    if not DEFS_FILE.exists():
        return {}
    content = DEFS_FILE.read_text()
    m = re.search(r'const DEFINITIONS = (\{.*?\});', content, re.DOTALL)
    return json.loads(m.group(1)) if m else {}


FONT_PATH = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def make_prompt(word, defn):
    hint = f': {defn[:80]}' if defn else ''
    return (
        f"Vibrant colorful digital illustration representing '{word}'{hint}. "
        "Educational art style, vivid saturated colors, imaginative scene. "
        "No text, no letters, no words visible anywhere in the image."
    )


def overlay_word(img_bytes, word):
    img = Image.open(io.BytesIO(img_bytes)).convert('RGBA')
    W, H = img.size

    # Semi-transparent dark gradient band at bottom
    band_h = int(H * 0.18)
    band = Image.new('RGBA', (W, band_h), (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    for y in range(band_h):
        alpha = int(200 * (y / band_h))
        bd.rectangle([0, y, W, y], fill=(0, 0, 0, alpha))
    img.paste(band, (0, H - band_h), band)

    draw = ImageDraw.Draw(img)
    font_size = int(H * 0.1)
    try:
        font = ImageFont.truetype(FONT_PATH, font_size)
    except Exception:
        font = ImageFont.load_default()

    text = word.upper()
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (W - tw) // 2
    ty = H - band_h + (band_h - th) // 2

    draw.text((tx + 2, ty + 2), text, font=font, fill=(0, 0, 0, 180))
    draw.text((tx, ty), text, font=font, fill=(255, 255, 255, 255))

    buf = io.BytesIO()
    img.convert('RGB').save(buf, format='PNG')
    return buf.getvalue()


def generate(word, prompt):
    body = json.dumps({
        'contents': [{'parts': [{'text': prompt}]}],
        'generationConfig': {
            'responseModalities': ['IMAGE'],
            'imageConfig': {'image_size': '512'},
        },
    }).encode()

    req = urllib.request.Request(
        ENDPOINT,
        data=body,
        headers={'Content-Type': 'application/json', 'x-goog-api-key': API_KEY},
        method='POST',
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read())

    # Gemini returns image as inlineData in parts
    parts = data['candidates'][0]['content']['parts']
    img_part = next(p for p in parts if 'inlineData' in p)
    raw = base64.b64decode(img_part['inlineData']['data'])
    return overlay_word(raw, word)


def process_word(idx, total, word, defs):
    prompt = make_prompt(word, defs.get(word))
    with _print_lock:
        print(f'[{idx:4}/{total}] {word:<20}', end='', flush=True)

    for attempt in range(5):
        try:
            img = generate(word, prompt)
            (IMAGES_DIR / f'{word}.png').write_bytes(img)
            with _print_lock:
                print(f'[{idx:4}/{total}] {word:<20} OK', flush=True)
            return True
        except urllib.error.HTTPError as e:
            body = e.read()[:300].decode(errors='replace')
            if e.code == 429:
                wait = 30 * (attempt + 1)
                with _print_lock:
                    print(f'[{idx:4}/{total}] {word:<20} 429, wait {wait}s', flush=True)
                time.sleep(wait)
            else:
                with _print_lock:
                    print(f'[{idx:4}/{total}] {word:<20} HTTP {e.code}: {body}', flush=True)
                return False
        except Exception as e:
            wait = 15 * (attempt + 1)
            with _print_lock:
                print(f'[{idx:4}/{total}] {word:<20} error: {e} — retry {wait}s', flush=True)
            if attempt < 4:
                time.sleep(wait)
            else:
                return False
    return False


def main():
    if not API_KEY:
        sys.exit('Error: GEMINI_API_KEY not set. Run: export GEMINI_API_KEY="..."')

    IMAGES_DIR.mkdir(exist_ok=True)
    words = [w.strip() for w in WORDS_FILE.read_text().splitlines() if w.strip()]
    defs  = load_definitions()

    todo  = [w for w in words if not (IMAGES_DIR / f'{w}.png').exists()]
    done  = len(words) - len(todo)
    est   = len(todo) * DELAY_SEC / WORKERS / 60
    print(f'{done} already done, {len(todo)} remaining (~{est:.0f} min with {WORKERS} workers)')

    futures = {}
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for i, word in enumerate(todo, 1):
            futures[pool.submit(process_word, i, len(todo), word, defs)] = word
            time.sleep(DELAY_SEC)   # stagger submissions to avoid burst

        for fut in as_completed(futures):
            pass  # results already printed inside process_word

    total_done = sum(1 for w in words if (IMAGES_DIR / f'{w}.png').exists())
    print(f'\nDone! {total_done}/{len(words)} images in {IMAGES_DIR}/')


if __name__ == '__main__':
    main()
