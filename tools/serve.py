"""Server lokal untuk development — seperti `python -m http.server`, tapi selalu menyuruh
browser memeriksa ulang file (Cache-Control: no-cache), jadi perubahan langsung terlihat.

Pakai:  python tools/serve.py          (port 8000)
        python tools/serve.py 5173     (port lain)
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class Server(ThreadingHTTPServer):
    # bawaan Python hanya 5 antrean; di Windows browser yang meminta ±35 file sekaligus
    # bisa kena "connection refused" dan halaman gagal dimuat
    request_queue_size = 128
    daemon_threads = True


class NoCacheHandler(SimpleHTTPRequestHandler):
    # URL bersih: /musik dilayani dari musik.html (sama seperti GitHub Pages)
    def translate_path(self, path):
        local = super().translate_path(path)
        p = Path(local)
        if not p.exists() and not p.suffix and p.with_suffix(".html").is_file():
            return str(p.with_suffix(".html"))
        return local

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    handler = partial(NoCacheHandler, directory=str(ROOT))
    print(f"Portfolio jalan di http://localhost:{port}  (Ctrl+C untuk berhenti)")
    Server(("", port), handler).serve_forever()
