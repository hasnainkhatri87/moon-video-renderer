# python shrink.py SRC_DIR DST_DIR -> re-encode c_*.mp4 to H.264 CRF 18, capped at 16 Mbps
# uses imageio-ffmpeg 0.8.2 so cloud and local encodes share one x264 build (safe stream-copy concat)
import glob, os, subprocess, sys
import imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
files = sorted(glob.glob(os.path.join(src, "**", "c_*.mp4"), recursive=True))
if not files: sys.exit("no chunks found")
for f in files:
    out = os.path.join(dst, os.path.basename(f))
    if os.path.exists(out): continue
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", f, "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "18",
                    "-maxrate", "16M", "-bufsize", "32M", "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.2",
                    "-r", "30", "-g", "60", out + ".part.mp4"], check=True)
    os.replace(out + ".part.mp4", out)
    print(os.path.basename(f), os.path.getsize(f) >> 20, "MB ->", os.path.getsize(out) >> 20, "MB", flush=True)
