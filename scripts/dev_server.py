"""Zero-dependency local HTTP development server for G0500: Pollution Detective."""

from __future__ import annotations

import argparse
import functools
import http.server
import os
import socketserver
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class DevRequestHandler(http.server.SimpleHTTPRequestHandler):
    """Static file handler configured for ES6 modules and local development."""

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
    }

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()


class ReusableTCPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128


def create_server(host: str = "127.0.0.1", port: int = 8000, directory: Path = PROJECT_ROOT) -> ReusableTCPServer:
    """Create a configured HTTP server rooted at the project directory."""
    handler = functools.partial(DevRequestHandler, directory=os.fspath(directory))
    return ReusableTCPServer((host, port), handler)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run local dev server for G0500: Pollution Detective.")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8000, help="Port to listen on (default: 8000)")
    args = parser.parse_args()

    server = create_server(host=args.host, port=args.port)
    actual_host, actual_port = server.server_address[:2]
    print(f"Serving G0500: Pollution Detective at http://{actual_host}:{actual_port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down dev server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
