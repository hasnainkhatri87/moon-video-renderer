# render the timeline to video chunks with headless Chrome -> ffmpeg (resumable), then concat
# python render.py [workers=2] [chunk_seconds=30] [t0] [t1]
import asyncio, base64, json, os, subprocess, sys, time
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
CH = os.path.join(HERE, "build", "chunks"); os.makedirs(CH, exist_ok=True)
TL = json.load(open(os.path.join(HERE, "web", "timeline.json"), encoding="utf-8"))
FPS = TL["fps"]; DUR = TL["duration"]
WORKERS = int(sys.argv[1]) if len(sys.argv) > 1 else 2
CHS = float(sys.argv[2]) if len(sys.argv) > 2 else 30
T0 = float(sys.argv[3]) if len(sys.argv) > 3 else 0
T1 = float(sys.argv[4]) if len(sys.argv) > 4 else DUR
NF = int(round(DUR * FPS))
chunks = []
f = int(T0 * FPS)
while f < min(NF, int(round(T1 * FPS))):
    n = min(int(CHS * FPS), min(NF, int(round(T1 * FPS))) - f); chunks.append((f, n)); f += n

# cloud sharding: SHARD=k/n renders every n-th chunk starting at k
if os.environ.get("SHARD"):
    k, n = map(int, os.environ["SHARD"].split("/")); chunks = chunks[k::n]
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")

async def worker(pw, wid, queue, stats):
    b = await pw.chromium.launch(channel="chrome", headless=True, args=["--ignore-gpu-blocklist", "--enable-gpu-rasterization", *os.environ.get("ANGLE", "--use-angle=d3d11").split(), "--disable-background-timer-throttling"])
    page = await b.new_page(viewport={"width": 1280, "height": 720})
    page.on("pageerror", lambda e: print(f"[w{wid}] JS", e))
    await page.goto("http://127.0.0.1:" + os.environ.get("PORT", "8780") + "/index.html?tl=timeline.json")
    await page.wait_for_function("window.ready === true", timeout=180000)
    while queue:
        f0, n = queue.pop(0); out = os.path.join(CH, f"c_{f0:06d}.mp4")
        if os.path.exists(out): continue
        tmp = out + ".part.mp4"
        ff = subprocess.Popen([FFMPEG, "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                               "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-r", str(FPS), tmp], stdin=subprocess.PIPE)
        t_start = time.time()
        for k in range(0, n, 6):   # 6 frames per round trip
            ts = [(f0 + j) / FPS for j in range(k, min(n, k + 6))]
            datas = await page.evaluate("ts => ts.map(t => window.frame(t, .93))", ts)
            for d in datas: ff.stdin.write(base64.b64decode(d.split(",", 1)[1]))
        ff.stdin.close(); ff.wait(); os.replace(tmp, out)
        stats["frames"] += n; el = time.time() - stats["t"]
        print(f"[w{wid}] chunk {f0 / FPS:7.1f}s  {n / (time.time() - t_start):5.1f} fps  total {stats['frames']}/{stats['todo']}  ETA {(stats['todo'] - stats['frames']) / max(1, stats['frames'] / el) / 60:5.1f} min", flush=True)
    await b.close()

async def main():
    queue = [c for c in chunks if not os.path.exists(os.path.join(CH, f"c_{c[0]:06d}.mp4"))]
    stats = {"frames": 0, "todo": sum(n for _, n in queue), "t": time.time()}
    print(f"{len(queue)} chunks to render ({stats['todo']} frames), {WORKERS} workers")
    async with async_playwright() as pw:
        await asyncio.gather(*[worker(pw, w, queue, stats) for w in range(WORKERS)])

if __name__ == "__main__":
    asyncio.run(main())
