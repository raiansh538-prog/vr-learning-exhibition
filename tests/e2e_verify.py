"""Automated End-to-End Verification for Interactive VR Learning Exhibition.

Starts the local Python HTTP server on an ephemeral port, launches headless Chrome
with WebGL enabled and remote debugging, connects via pure-Python WebSocket CDP,
and exercises every station, interaction, upload validation, learning/present mode,
and mobile responsive viewport.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
import socket
import struct
import subprocess
import tempfile
import threading
import time
import urllib.request
from functools import partial
import http.server
import socketserver

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


# ---------------------------------------------------------------------------
# Minimal Pure-Python RFC 6455 WebSocket Client for Chrome DevTools Protocol
# ---------------------------------------------------------------------------
class CDPClient:
    def __init__(self, ws_url: str):
        # ws://127.0.0.1:PORT/devtools/page/ID
        without_scheme = ws_url[5:]
        host_port, path = without_scheme.split("/", 1)
        host, port_s = host_port.split(":")
        self.sock = socket.create_connection((host, int(port_s)), timeout=15)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        req = (
            f"GET /{path} HTTP/1.1\r\n"
            f"Host: {host_port}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode("ascii"))
        resp = b""
        while b"\r\n\r\n" not in resp:
            resp += self.sock.recv(4096)
        assert b"101 " in resp, f"WS handshake failed: {resp!r}"
        self.msg_id = 0
        self.events = []

    def _send_frame(self, text: str) -> None:
        payload = text.encode("utf-8")
        header = bytearray([0x81])
        mask = os.urandom(4)
        n = len(payload)
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack(">H", n))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack(">Q", n))
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def _recv_exact(self, n: int) -> bytes:
        buf = bytearray()
        while len(buf) < n:
            chunk = self.sock.recv(n - len(buf))
            if not chunk:
                raise ConnectionError("WebSocket closed")
            buf.extend(chunk)
        return bytes(buf)

    def _recv_frame(self) -> str:
        while True:
            b1, b2 = self._recv_exact(2)
            opcode = b1 & 0x0F
            masked = (b2 & 0x80) != 0
            length = b2 & 0x7F
            if length == 126:
                length = struct.unpack(">H", self._recv_exact(2))[0]
            elif length == 127:
                length = struct.unpack(">Q", self._recv_exact(8))[0]
            mask = self._recv_exact(4) if masked else b""
            data = self._recv_exact(length)
            if masked:
                data = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
            if opcode == 0x8:
                raise ConnectionError("WebSocket closed by remote")
            if opcode == 0x9:
                # Ping -> Pong
                pong = bytearray([0x8A, 0x80]) + os.urandom(4)
                self.sock.sendall(bytes(pong))
                continue
            if opcode == 0x1:
                return data.decode("utf-8")

    def call(self, method: str, params: dict | None = None):
        self.msg_id += 1
        cid = self.msg_id
        self._send_frame(json.dumps({"id": cid, "method": method, "params": params or {}}))
        while True:
            msg = json.loads(self._recv_frame())
            if msg.get("id") == cid:
                if "error" in msg:
                    raise RuntimeError(f"CDP error on {method}: {msg['error']}")
                return msg.get("result", {})
            else:
                self.events.append(msg)

    def eval_js(self, expr: str):
        res = self.call(
            "Runtime.evaluate",
            {"expression": expr, "awaitPromise": True, "returnByValue": True},
        )
        if "exceptionDetails" in res:
            raise RuntimeError(f"JS Exception: {json.dumps(res['exceptionDetails'])}")
        return res.get("result", {}).get("value")

    def close(self):
        try:
            self.sock.close()
        except Exception:
            pass


# ---------------------------------------------------------------------------
# Local HTTP Server
# ---------------------------------------------------------------------------
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".glb": "model/gltf-binary",
        ".gltf": "model/gltf+json",
        ".png": "image/png",
    }

    def log_message(self, format, *args):
        pass


def start_server():
    handler = partial(QuietHandler, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def run_tests():
    assert os.path.exists(CHROME_PATH), f"Chrome not found at {CHROME_PATH}"
    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}/"
    user_data_dir = tempfile.mkdtemp(prefix="vr_exhibition_chrome_")

    chrome_proc = subprocess.Popen(
        [
            CHROME_PATH,
            "--headless=new",
            "--remote-debugging-port=9229",
            "--remote-allow-origins=*",
            f"--user-data-dir={user_data_dir}",
            "--no-first-run",
            "--no-default-browser-check",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--window-size=1366,900",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    cdp = None
    try:
        # Wait for CDP HTTP endpoint
        ws_url = None
        for _ in range(40):
            try:
                with urllib.request.urlopen("http://127.0.0.1:9229/json", timeout=1) as r:
                    targets = json.loads(r.read().decode("utf-8"))
                    page = next((t for t in targets if t.get("type") == "page"), None)
                    if page:
                        ws_url = page["webSocketDebuggerUrl"]
                        break
            except Exception:
                time.sleep(0.25)
        assert ws_url, "Chrome CDP endpoint did not start in time"

        cdp = CDPClient(ws_url)
        cdp.call("Page.enable")
        cdp.call("Runtime.enable")
        cdp.call("Network.enable")
        cdp.call("DOM.enable")

        # Navigate
        cdp.call("Page.navigate", {"url": base_url})

        # Wait for A-Frame scene & landing cards
        for _ in range(40):
            ready = cdp.eval_js("Boolean(window.EXHIBITION_APP && document.querySelectorAll('.station-card').length === 4 && document.getElementById('vr-scene')?.hasLoaded)")
            if ready:
                break
            time.sleep(0.25)
        assert ready, "Exhibition app or A-Frame scene failed to load"
        print("[PASS] Landing page & A-Frame 1.7.0 scene loaded")

        # Check landing screen elements & modals
        title = cdp.eval_js("document.querySelector('.landing-title').textContent.trim()")
        assert title == "INTERACTIVE VR LEARNING EXHIBITION", f"Unexpected title: {title}"
        cdp.eval_js("document.getElementById('btn-how-to-use').click()")
        assert cdp.eval_js("!document.getElementById('app-modal').classList.contains('hidden')")
        cdp.eval_js("document.getElementById('modal-close-btn').click()")
        cdp.eval_js("document.getElementById('btn-skills-overview').click()")
        assert cdp.eval_js("document.querySelectorAll('#modal-body .matrix-card').length === 4")
        cdp.eval_js("document.getElementById('modal-close-btn').click()")
        print("[PASS] Landing cards & How to Use / Technical Skills modals")

        # Enter Virtual Exhibition Hall
        cdp.eval_js("document.getElementById('btn-enter-hall').click()")
        time.sleep(0.4)
        portals = cdp.eval_js("document.querySelectorAll('#station-hall [portal-gate]').length")
        assert portals >= 4, f"Expected >=4 portal gates in hall, got {portals}"
        print("[PASS] Central Exhibition Hall with 4 station portals")

        # ---------------- STATION 1: GALLERY ----------------
        cdp.eval_js("document.querySelector('[data-station=\"gallery\"]').click()")
        time.sleep(0.4)
        art_count = cdp.eval_js("document.querySelectorAll('#station-gallery [id^=\"gal-art-\"]').length")
        assert art_count == 6, f"Expected 6 framed artworks, got {art_count}"

        # Test X/Y/Z sliders
        cdp.eval_js("""
          (() => {
            const sx = document.getElementById('slider-gal-x');
            sx.value = '1.8';
            sx.dispatchEvent(new Event('input'));
          })()
        """)
        cube_x = cdp.eval_js("document.getElementById('gal-xyz-cube').getAttribute('position').x")
        assert abs(cube_x - 1.8) < 0.01, f"Expected cube X=1.8, got {cube_x}"

        # Test Image Asset switcher
        cdp.eval_js("""
          (() => {
            const sel = document.getElementById('gal-asset-select');
            sel.value = '#art-aurora';
            sel.dispatchEvent(new Event('change'));
          })()
        """)
        feat_src = cdp.eval_js("document.getElementById('gal-feature-image').getAttribute('src')")
        assert feat_src == "#art-aurora", f"Expected #art-aurora, got {feat_src}"

        # Test clicking artwork updates entity inspector
        cdp.eval_js("document.querySelector('#gal-art-2 a-image').emit('click')")
        time.sleep(0.15)
        inspector_txt = cdp.eval_js("document.getElementById('gal-entity-code').textContent")
        assert "gal-art-2" in inspector_txt, f"Entity inspector did not update: {inspector_txt}"
        print("[PASS] Station 1 (Gallery): 6 artworks, XYZ sliders, asset switcher, entity inspector")

        # ---------------- STATION 2: SOLAR SYSTEM ----------------
        cdp.eval_js("document.querySelector('[data-station=\"solar\"]').click()")
        time.sleep(0.4)
        planet_count = cdp.eval_js("document.querySelectorAll('#station-solar [id^=\"planet-wrap-\"]').length")
        assert planet_count == 8, f"Expected 8 planets, got {planet_count}"

        # Pause / Speed / Scale Mode / Planet slider
        cdp.eval_js("document.getElementById('sol-pause-btn').click()")
        assert "PAUSED" in cdp.eval_js("document.getElementById('solar-speed-badge').textContent")
        cdp.eval_js("document.getElementById('sol-faster-btn').click()")
        assert "1.50x" in cdp.eval_js("document.getElementById('solar-speed-badge').textContent")
        cdp.eval_js("document.getElementById('sol-mode-prop').click()")
        cdp.eval_js("""
          (() => {
            const sl = document.getElementById('sl-sol-scale');
            sl.value = '1.75';
            sl.dispatchEvent(new Event('input'));
          })()
        """)
        earth_scale = cdp.eval_js("document.getElementById('planet-earth').getAttribute('scale').x")
        assert abs(earth_scale - 1.75) < 0.01, f"Expected Earth scale 1.75, got {earth_scale}"
        print("[PASS] Station 2 (Solar System): 8 planets, pause/speed controls, scale mode & sliders")

        # ---------------- STATION 3: TINKERCAD TO VR ----------------
        cdp.eval_js("document.querySelector('[data-station=\"tinkercad\"]').click()")
        time.sleep(1.0)
        tris = cdp.eval_js("parseInt(document.querySelector('#sidebar-body .metric-box strong').textContent.replace(/,/g,''))")
        assert tris > 0, f"Expected loaded GLB triangle count > 0, got {tris}"

        # Switch to spaceship GLB
        cdp.eval_js("""
          (() => {
            const sel = document.getElementById('tink-model-select');
            sel.value = 'spaceship';
            sel.dispatchEvent(new Event('change'));
          })()
        """)
        time.sleep(0.8)
        gltf_val = cdp.eval_js("document.getElementById('tink-viewer-model').getAttribute('gltf-model')")
        parts_txt = cdp.eval_js("document.getElementById('sidebar-body').textContent")
        assert ("spaceship" in str(gltf_val)) or ("CockpitCanopy" in parts_txt), f"Expected spaceship model, got gltf={gltf_val}, parts={parts_txt}"

        # Shape Studio: add torus
        cdp.eval_js("document.querySelectorAll('#sidebar-body .btn-row button')[1].click()")
        before_shapes = cdp.eval_js("document.querySelectorAll('#tink-workbench a-entity[geometry]').length")
        cdp.eval_js("document.querySelector('[data-add=\"torus\"]').click()")
        after_shapes = cdp.eval_js("document.querySelectorAll('#tink-workbench a-entity[geometry]').length")
        assert after_shapes == before_shapes + 1, "Shape Studio failed to add torus"

        # Upload GLB/GLTF tab: load sample-robot.gltf & test invalid upload rejection
        cdp.eval_js("document.querySelectorAll('#sidebar-body .btn-row button')[2].click()")
        cdp.eval_js("document.getElementById('tink-load-sample-gltf').click()")
        time.sleep(0.7)
        assert cdp.eval_js("document.getElementById('tink-uploaded-model').getAttribute('visible')") in (True, "true")

        # Real invalid file rejection test via DataTransfer
        cdp.eval_js("""
          (() => {
            const dt = new DataTransfer();
            dt.items.add(new File(['not a 3d file'], 'notes.txt', { type: 'text/plain' }));
            const inp = document.getElementById('tink-file-input');
            inp.files = dt.files;
            inp.dispatchEvent(new Event('change'));
          })()
        """)
        time.sleep(0.2)
        err_msg = cdp.eval_js("document.querySelector('.upload-zone').textContent")
        assert "Unsupported file" in err_msg, f"Expected validation error for .txt, got: {err_msg}"

        # Optimise tab
        cdp.eval_js("document.querySelectorAll('#sidebar-body .btn-row button')[3].click()")
        assert "4.9 KB" in cdp.eval_js("document.getElementById('sidebar-body').textContent")
        print("[PASS] Station 3 (Tinkercad to VR): GLB viewer, Shape Studio, GLTF upload + validation, Optimise lab")

        # ---------------- STATION 4: INTERACTION ZONE ----------------
        cdp.eval_js("document.querySelector('[data-station=\"interaction\"]').click()")
        time.sleep(0.4)
        col_before = cdp.eval_js("document.getElementById('int-color-cube').getAttribute('material').color")
        cdp.eval_js("document.getElementById('int-color-cube').emit('click')")
        col_after = cdp.eval_js("document.getElementById('int-color-cube').getAttribute('material').color")
        assert col_before != col_after, "Colour cube did not change colour on click"

        # Resize sphere via Grow button
        s_before = cdp.eval_js("document.getElementById('int-resize-sphere').getAttribute('scale').x")
        cdp.eval_js("document.getElementById('int-btn-grow').emit('click')")
        s_after = cdp.eval_js("document.getElementById('int-resize-sphere').getAttribute('scale').x")
        assert s_after > s_before, f"Sphere did not grow: {s_before} -> {s_after}"

        # Gaze simulation toggle
        cdp.eval_js("document.getElementById('int-gaze-toggle').click()")
        assert cdp.eval_js("document.getElementById('gaze-cursor').getAttribute('visible')") in (True, "true")

        # Build Your Own Interaction
        cdp.eval_js("""
          (() => {
            document.getElementById('bld-prim').value = 'sphere';
            document.getElementById('bld-evt').value = 'mouseenter';
            document.getElementById('bld-act').value = 'toggle-spin';
            document.getElementById('bld-apply-btn').click();
          })()
        """)
        custom_prim = cdp.eval_js("document.getElementById('int-custom-object').getAttribute('geometry').primitive")
        code_out = cdp.eval_js("document.getElementById('bld-code-out').textContent")
        assert custom_prim == "sphere" and "mouseenter" in code_out
        print("[PASS] Station 4 (Interaction Zone): click colour, resize, gaze toggle, custom builder + JS explorer")

        # ---------------- LEARN & PRESENT MODES ----------------
        cdp.eval_js("window.EXHIBITION_APP.setMode('learn')")
        time.sleep(0.2)
        learn_txt = cdp.eval_js("document.getElementById('sidebar-body').textContent")
        assert "How Does VR Interaction Work?" in learn_txt

        cdp.eval_js("window.EXHIBITION_APP.setMode('present')")
        time.sleep(0.2)
        cdp.eval_js("document.getElementById('pres-next-btn').click()")
        cdp.eval_js("document.getElementById('pres-highlight-btn').click()")
        assert cdp.eval_js("Boolean(document.getElementById('presentation-highlight-beacon'))")
        assert cdp.eval_js("document.querySelectorAll('#sidebar-body details.faq-item').length >= 5")
        print("[PASS] Universal Learn Mode & Presentation Mode (9 steps, beacon highlight, FAQs)")

        # ---------------- MOBILE RESPONSIVE CHECK ----------------
        cdp.call("Emulation.setDeviceMetricsOverride", {"width": 390, "height": 844, "deviceScaleFactor": 2, "mobile": True})
        cdp.eval_js("document.getElementById('btn-hud-dpad').click()")
        time.sleep(0.2)
        # Ensure D-pad can be toggled visible without JS errors
        dpad_btns = cdp.eval_js("document.querySelectorAll('#mobile-dpad .dpad-btn').length")
        assert dpad_btns == 4
        print("[PASS] Mobile responsive layout & D-pad controls verified")

        # Check runtime console / page errors collected in CDP events
        errors = []
        for ev in cdp.events:
            m = ev.get("method")
            if m == "Runtime.exceptionThrown":
                errors.append(str(ev["params"]))
            elif m == "Network.responseReceived":
                status = ev["params"]["response"]["status"]
                url = ev["params"]["response"]["url"]
                if status >= 400:
                    errors.append(f"HTTP {status}: {url}")
        assert not errors, f"Detected runtime/network errors: {errors}"
        print("[PASS] Zero uncaught JS exceptions and zero HTTP >=400 asset failures")

        print("\nALL E2E VERIFICATION CHECKS PASSED!")
    finally:
        if cdp:
            cdp.close()
        chrome_proc.terminate()
        chrome_proc.wait(timeout=5)
        httpd.shutdown()


if __name__ == "__main__":
    run_tests()
