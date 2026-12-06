#!/usr/bin/env python3
"""Serve controlled loopback-only HTTP and HTTPS fixtures using the standard library."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import ssl
import threading


class FixtureHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cert', required=True, type=Path)
    parser.add_argument('--key', required=True, type=Path)
    parser.add_argument('--http-port', type=int, default=4179)
    parser.add_argument('--resource-port', type=int, default=4180)
    parser.add_argument('--https-port', type=int, default=4443)
    args = parser.parse_args()
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(args.cert, args.key)
    handler = partial(FixtureHandler, directory=str(Path(__file__).resolve().parent.parent / 'demo'))
    servers = []
    try:
        for port in (args.http_port, args.resource_port, args.https_port):
            server = ThreadingHTTPServer(('127.0.0.1', port), handler)
            servers.append(server)
            if port == args.https_port:
                server.socket = context.wrap_socket(server.socket, server_side=True)
        for server in servers:
            threading.Thread(target=server.serve_forever, daemon=True).start()
        print(f'HTTP fixture: http://127.0.0.1:{args.http_port}/', flush=True)
        print(f'Controlled resources: http://127.0.0.1:{args.resource_port}/', flush=True)
        print(f'HTTPS fixture: https://127.0.0.1:{args.https_port}/', flush=True)
        print('Press Ctrl+C to stop.', flush=True)
        threading.Event().wait()
    except KeyboardInterrupt:
        pass
    finally:
        for server in servers:
            server.server_close()


if __name__ == '__main__':
    main()
