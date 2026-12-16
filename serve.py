import functools
import http.server
import os


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'application/javascript',
        '.mjs': 'application/javascript',
        '.webmanifest': 'application/manifest+json',
        '.glb': 'model/gltf-binary',
        '.gltf': 'model/gltf+json',
        '.wasm': 'application/wasm',
    }

    def end_headers(self):
        path = self.path.split('?', 1)[0]
        if path.startswith(('/assets/', '/vendor/', '/icons/')):
            self.send_header('Cache-Control', 'public, max-age=86400')
        else:
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    port = int(os.environ.get('PORT', '8080'))
    root = os.path.dirname(os.path.abspath(__file__))
    server = http.server.ThreadingHTTPServer(
        ('0.0.0.0', port),
        functools.partial(Handler, directory=root),
    )
    server.serve_forever()
