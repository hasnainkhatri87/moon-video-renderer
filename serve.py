# dev server for web/: threaded, HTTP Range support (audio seeking), no caching
import os, re, sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store"); self.send_header("Accept-Ranges", "bytes"); super().end_headers()
    def do_GET(self):
        rng = self.headers.get("Range"); path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path): return super().do_GET()
        m = re.match(r"bytes=(\d*)-(\d*)", rng); size = os.path.getsize(path)
        a = int(m.group(1)) if m.group(1) else max(0, size - int(m.group(2))); b = int(m.group(2)) if m.group(1) and m.group(2) else size - 1
        b = min(b, size - 1)
        if a > b: self.send_response(416); self.send_header("Content-Range", f"bytes */{size}"); self.end_headers(); return
        self.send_response(206); self.send_header("Content-Type", self.guess_type(path)); self.send_header("Content-Range", f"bytes {a}-{b}/{size}")
        self.send_header("Content-Length", str(b - a + 1)); self.end_headers()
        try:
            with open(path, "rb") as f:
                f.seek(a); left = b - a + 1
                while left > 0:
                    chunk = f.read(min(1 << 16, left)); 
                    if not chunk: break
                    self.wfile.write(chunk); left -= len(chunk)
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError): pass
    def copyfile(self, src, dst):
        try: super().copyfile(src, dst)
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError): pass
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8770
ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
