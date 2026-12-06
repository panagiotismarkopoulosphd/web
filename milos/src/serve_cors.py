#!/usr/bin/env python3
"""Local test server that adds Access-Control-Allow-Origin: * (like GitHub Pages).
Usage: python3 src/serve_cors.py <dir> <port>"""
import functools, http.server, sys
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*'); super().end_headers()
    def log_message(self, *a): pass
d, port = sys.argv[1], int(sys.argv[2])
http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=d)).serve_forever()
