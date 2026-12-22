"""Generate valid local glTF 2.0 (.glb / .gltf) 3D models and PNG artwork/textures.

Uses only the Python standard library so assets are reproducible with zero
external dependencies.
"""
from __future__ import annotations

import base64
import json
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(ROOT, "assets", "models")
IMAGES_DIR = os.path.join(ROOT, "assets", "images")
TEXTURES_DIR = os.path.join(ROOT, "assets", "textures")


# ---------------------------------------------------------------------------
# Pure-Python PNG encoder
# ---------------------------------------------------------------------------
def write_png(path: str, width: int, height: int, rgb_bytes: bytearray) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    raw = bytearray()
    stride = width * 3
    for y in range(height):
        raw.append(0)  # filter type 0
        start = y * stride
        raw.extend(rgb_bytes[start : start + stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    idat = zlib.compress(bytes(raw), level=6)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def make_canvas(w: int, h: int, bg=(15, 23, 42)) -> bytearray:
    buf = bytearray(w * h * 3)
    r, g, b = bg
    for i in range(0, len(buf), 3):
        buf[i] = r
        buf[i + 1] = g
        buf[i + 2] = b
    return buf


def blend_pixel(buf: bytearray, w: int, h: int, x: int, y: int, col, alpha: float = 1.0) -> None:
    if x < 0 or y < 0 or x >= w or y >= h:
        return
    idx = (y * w + x) * 3
    if alpha >= 1.0:
        buf[idx], buf[idx + 1], buf[idx + 2] = col
    else:
        inv = 1.0 - alpha
        buf[idx] = int(buf[idx] * inv + col[0] * alpha)
        buf[idx + 1] = int(buf[idx + 1] * inv + col[1] * alpha)
        buf[idx + 2] = int(buf[idx + 2] * inv + col[2] * alpha)


def fill_rect(buf, w, h, x0, y0, x1, y1, col, alpha=1.0):
    for y in range(max(0, y0), min(h, y1)):
        for x in range(max(0, x0), min(w, x1)):
            blend_pixel(buf, w, h, x, y, col, alpha)


def fill_circle(buf, w, h, cx, cy, r, col, alpha=1.0):
    r2 = r * r
    for y in range(max(0, int(cy - r)), min(h, int(cy + r + 1))):
        dy = y - cy
        for x in range(max(0, int(cx - r)), min(w, int(cx + r + 1))):
            dx = x - cx
            if dx * dx + dy * dy <= r2:
                blend_pixel(buf, w, h, x, y, col, alpha)


def generate_artworks_and_textures() -> None:
    os.makedirs(IMAGES_DIR, exist_ok=True)
    os.makedirs(TEXTURES_DIR, exist_ok=True)
    w, h = 512, 384

    # 1. Cosmic Horizon (Digital Gradient + Geometric Planets)
    buf = make_canvas(w, h)
    for y in range(h):
        t = y / (h - 1)
        r = int(12 + 42 * (1 - t) + 18 * math.sin(t * math.pi))
        g = int(16 + 28 * t + 35 * (1 - t) * t)
        b = int(48 + 90 * (1 - t))
        for x in range(w):
            idx = (y * w + x) * 3
            buf[idx], buf[idx + 1], buf[idx + 2] = min(255, r), min(255, g), min(255, b)
    # Stars
    for i in range(90):
        sx = (i * 197 + 31) % w
        sy = (i * 113 + 17) % (h // 2 + 40)
        fill_circle(buf, w, h, sx, sy, 1 + (i % 2), (240, 248, 255), 0.85)
    fill_circle(buf, w, h, 355, 125, 68, (6, 182, 212), 0.92)
    fill_circle(buf, w, h, 338, 108, 52, (59, 130, 246), 0.55)
    fill_circle(buf, w, h, 145, 220, 34, (245, 158, 11), 0.95)
    # Horizon mountain silhouettes
    for x in range(w):
        ridge = int(265 + 32 * math.sin(x * 0.018) + 16 * math.cos(x * 0.043))
        for y in range(ridge, h):
            blend_pixel(buf, w, h, x, y, (10, 15, 32), 0.95)
    write_png(os.path.join(IMAGES_DIR, "art-cosmic-horizon.png"), w, h, buf)

    # 2. Bauhaus Geometry (Student Modernist Study)
    buf = make_canvas(w, h, (244, 241, 234))
    fill_rect(buf, w, h, 36, 36, 220, 220, (30, 58, 138))
    fill_circle(buf, w, h, 325, 145, 95, (239, 68, 68))
    fill_rect(buf, w, h, 140, 175, 465, 225, (245, 158, 11), 0.9)
    fill_rect(buf, w, h, 75, 255, 320, 340, (15, 23, 42))
    fill_circle(buf, w, h, 390, 295, 52, (6, 182, 212))
    fill_rect(buf, w, h, 240, 30, 255, 355, (17, 24, 39), 0.85)
    write_png(os.path.join(IMAGES_DIR, "art-bauhaus-study.png"), w, h, buf)

    # 3. Cyber Wave Grid
    buf = make_canvas(w, h, (8, 12, 28))
    for y in range(h):
        for x in range(w):
            wave = math.sin(x * 0.03 + y * 0.02) + math.cos(y * 0.04 - x * 0.015)
            v = int(128 + 120 * math.sin(wave * 1.4))
            if x % 32 < 2 or y % 32 < 2:
                blend_pixel(buf, w, h, x, y, (6, 182, 212), 0.5)
            elif abs(wave) < 0.14:
                blend_pixel(buf, w, h, x, y, (139, 92, 246), 0.85)
            else:
                blend_pixel(buf, w, h, x, y, (18, max(20, v // 4), min(255, v // 2 + 40)), 0.35)
    fill_circle(buf, w, h, 256, 192, 62, (59, 130, 246), 0.35)
    fill_circle(buf, w, h, 256, 192, 34, (6, 182, 212), 0.75)
    write_png(os.path.join(IMAGES_DIR, "art-cyber-wave.png"), w, h, buf)

    # 4. Golden Mandala / Harmonic Orbits
    buf = make_canvas(w, h, (17, 24, 39))
    cx, cy = w // 2, h // 2
    for y in range(h):
        for x in range(w):
            dx, dy = x - cx, y - cy
            dist = math.sqrt(dx * dx + dy * dy)
            ang = math.atan2(dy, dx)
            ring = math.sin(dist * 0.12) * math.cos(ang * 8.0)
            if ring > 0.45 and dist < 165:
                blend_pixel(buf, w, h, x, y, (245, 158, 11), 0.9)
            elif abs((dist % 38) - 19) < 2 and dist < 170:
                blend_pixel(buf, w, h, x, y, (56, 189, 248), 0.75)
    fill_circle(buf, w, h, cx, cy, 24, (250, 204, 21))
    write_png(os.path.join(IMAGES_DIR, "art-harmonic-orbits.png"), w, h, buf)

    # 5. Architectural Blueprint
    buf = make_canvas(w, h, (14, 42, 92))
    for x in range(0, w, 24):
        fill_rect(buf, w, h, x, 0, x + 1, h, (56, 189, 248), 0.25)
    for y in range(0, h, 24):
        fill_rect(buf, w, h, 0, y, w, y + 1, (56, 189, 248), 0.25)
    # Wireframe pavilion silhouette
    fill_rect(buf, w, h, 96, 280, 416, 286, (224, 242, 254))
    fill_rect(buf, w, h, 120, 150, 392, 156, (224, 242, 254))
    for px in (130, 195, 256, 317, 382):
        fill_rect(buf, w, h, px - 3, 150, px + 3, 280, (186, 230, 253))
    # Roof arch
    for x in range(110, 403):
        arch_y = int(150 - 65 * math.sin((x - 110) / 292.0 * math.pi))
        fill_rect(buf, w, h, x, arch_y - 2, x + 2, arch_y + 2, (240, 249, 255))
    write_png(os.path.join(IMAGES_DIR, "art-blueprint.png"), w, h, buf)

    # 6. Emerald Aurora
    buf = make_canvas(w, h, (6, 18, 30))
    for y in range(h):
        for x in range(w):
            band = math.exp(-((y - (165 + 48 * math.sin(x * 0.015))) ** 2) / 1400.0)
            band2 = math.exp(-((y - (130 + 35 * math.cos(x * 0.022))) ** 2) / 900.0)
            r = int(12 + 40 * band2)
            g = int(28 + 205 * band + 90 * band2)
            b = int(45 + 140 * band + 165 * band2)
            idx = (y * w + x) * 3
            buf[idx], buf[idx + 1], buf[idx + 2] = min(255, r), min(255, g), min(255, b)
    for x in range(w):
        tree = int(295 + 18 * math.sin(x * 0.08) + 10 * math.cos(x * 0.21))
        for y in range(tree, h):
            blend_pixel(buf, w, h, x, y, (7, 13, 22), 1.0)
    write_png(os.path.join(IMAGES_DIR, "art-aurora.png"), w, h, buf)

    # Floor tile texture (256x256 subtle museum terrazzo/grid)
    tw, th = 256, 256
    tbuf = make_canvas(tw, th, (24, 32, 48))
    for y in range(th):
        for x in range(tw):
            tile = ((x // 64) + (y // 64)) % 2
            base = (30, 41, 59) if tile == 0 else (24, 33, 50)
            if x % 64 < 2 or y % 64 < 2:
                base = (51, 65, 85)
            idx = (y * tw + x) * 3
            tbuf[idx], tbuf[idx + 1], tbuf[idx + 2] = base
    write_png(os.path.join(TEXTURES_DIR, "museum-floor.png"), tw, th, tbuf)

    # Cyber grid texture (256x256)
    gbuf = make_canvas(tw, th, (9, 14, 28))
    for y in range(th):
        for x in range(tw):
            if x % 32 < 2 or y % 32 < 2:
                col = (6, 182, 212) if (x % 128 < 2 or y % 128 < 2) else (30, 64, 115)
                idx = (y * tw + x) * 3
                gbuf[idx], gbuf[idx + 1], gbuf[idx + 2] = col
    write_png(os.path.join(TEXTURES_DIR, "lab-grid.png"), tw, th, gbuf)


# ---------------------------------------------------------------------------
# Pure-Python glTF 2.0 (.glb / .gltf) geometry builder
# ---------------------------------------------------------------------------
class MeshBuilder:
    def __init__(self):
        self.primitives = []  # list of (positions, normals, indices, material_idx, name)
        self.materials = []

    def add_material(self, name: str, rgba=(0.8, 0.8, 0.8, 1.0), metallic=0.1, roughness=0.6, emissive=(0.0, 0.0, 0.0)) -> int:
        self.materials.append({
            "name": name,
            "pbrMetallicRoughness": {
                "baseColorFactor": list(rgba),
                "metallicFactor": metallic,
                "roughnessFactor": roughness,
            },
            "emissiveFactor": list(emissive),
        })
        return len(self.materials) - 1

    @staticmethod
    def _transform_pts(pts, offset=(0, 0, 0), rot_y=0.0):
        ox, oy, oz = offset
        c, s = math.cos(rot_y), math.sin(rot_y)
        out = []
        for x, y, z in pts:
            rx = x * c + z * s
            rz = -x * s + z * c
            out.append((rx + ox, y + oy, rz + oz))
        return out

    def add_box(self, size=(1, 1, 1), offset=(0, 0, 0), mat=0, name="Box"):
        sx, sy, sz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        ox, oy, oz = offset
        faces = [
            # normal, 4 corners CCW
            ((0, 0, 1), [(-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]),
            ((0, 0, -1), [(sx, -sy, -sz), (-sx, -sy, -sz), (-sx, sy, -sz), (sx, sy, -sz)]),
            ((1, 0, 0), [(sx, -sy, sz), (sx, -sy, -sz), (sx, sy, -sz), (sx, sy, sz)]),
            ((-1, 0, 0), [(-sx, -sy, -sz), (-sx, -sy, sz), (-sx, sy, sz), (-sx, sy, -sz)]),
            ((0, 1, 0), [(-sx, sy, sz), (sx, sy, sz), (sx, sy, -sz), (-sx, sy, -sz)]),
            ((0, -1, 0), [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, -sy, sz), (-sx, -sy, sz)]),
        ]
        pos, norm, idx = [], [], []
        for n, corners in faces:
            base = len(pos)
            for cx, cy, cz in corners:
                pos.append((cx + ox, cy + oy, cz + oz))
                norm.append(n)
            idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
        self.primitives.append((pos, norm, idx, mat, name))

    def add_cone_or_prism(self, radius=0.5, height=1.0, sides=4, offset=(0, 0, 0), rot_y=0.0, mat=0, name="Pyramid"):
        ox, oy, oz = offset
        hy = height * 0.5
        pos, norm, idx = [], [], []
        ring = []
        for i in range(sides):
            a = rot_y + (2.0 * math.pi * i) / sides
            ring.append((math.cos(a) * radius, -hy, math.sin(a) * radius))
        apex = (0.0, hy, 0.0)
        # Side triangles
        for i in range(sides):
            p0 = ring[i]
            p1 = ring[(i + 1) % sides]
            # Face normal (note winding p1, p0, apex for outward normal)
            ux, uy, uz = p0[0] - p1[0], p0[1] - p1[1], p0[2] - p1[2]
            vx, vy, vz = apex[0] - p1[0], apex[1] - p1[1], apex[2] - p1[2]
            nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
            ln = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            n = (nx / ln, ny / ln, nz / ln)
            base = len(pos)
            for px, py, pz in (p1, p0, apex):
                pos.append((px + ox, py + oy, pz + oz))
                norm.append(n)
            idx.extend([base, base + 1, base + 2])
        # Bottom cap
        c_idx = len(pos)
        pos.append((ox, -hy + oy, oz))
        norm.append((0.0, -1.0, 0.0))
        for px, py, pz in ring:
            pos.append((px + ox, py + oy, pz + oz))
            norm.append((0.0, -1.0, 0.0))
        for i in range(sides):
            idx.extend([c_idx, c_idx + 1 + i, c_idx + 1 + ((i + 1) % sides)])
        self.primitives.append((pos, norm, idx, mat, name))

    def add_cylinder(self, r_bottom=0.5, r_top=0.5, height=1.0, sides=16, offset=(0, 0, 0), mat=0, name="Cylinder"):
        ox, oy, oz = offset
        hy = height * 0.5
        pos, norm, idx = [], [], []
        for i in range(sides):
            a0 = (2.0 * math.pi * i) / sides
            a1 = (2.0 * math.pi * (i + 1)) / sides
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            base = len(pos)
            b0 = (c0 * r_bottom + ox, -hy + oy, s0 * r_bottom + oz)
            b1 = (c1 * r_bottom + ox, -hy + oy, s1 * r_bottom + oz)
            t1 = (c1 * r_top + ox, hy + oy, s1 * r_top + oz)
            t0 = (c0 * r_top + ox, hy + oy, s0 * r_top + oz)
            pos.extend([b1, b0, t0, t1])
            norm.extend([(c1, 0, s1), (c0, 0, s0), (c0, 0, s0), (c1, 0, s1)])
            idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
        # Caps
        top_c = len(pos)
        pos.append((ox, hy + oy, oz))
        norm.append((0, 1, 0))
        for i in range(sides):
            a = (2.0 * math.pi * i) / sides
            pos.append((math.cos(a) * r_top + ox, hy + oy, math.sin(a) * r_top + oz))
            norm.append((0, 1, 0))
        for i in range(sides):
            idx.extend([top_c, top_c + 1 + ((i + 1) % sides), top_c + 1 + i])
        bot_c = len(pos)
        pos.append((ox, -hy + oy, oz))
        norm.append((0, -1, 0))
        for i in range(sides):
            a = (2.0 * math.pi * i) / sides
            pos.append((math.cos(a) * r_bottom + ox, -hy + oy, math.sin(a) * r_bottom + oz))
            norm.append((0, -1, 0))
        for i in range(sides):
            idx.extend([bot_c, bot_c + 1 + i, bot_c + 1 + ((i + 1) % sides)])
        self.primitives.append((pos, norm, idx, mat, name))

    def add_uv_sphere(self, radius=0.5, rings=12, segments=24, offset=(0, 0, 0), mat=0, name="Sphere"):
        ox, oy, oz = offset
        pos, norm, idx = [], [], []
        for r in range(rings + 1):
            phi = math.pi * r / rings
            sp, cp = math.sin(phi), math.cos(phi)
            for s in range(segments + 1):
                theta = 2.0 * math.pi * s / segments
                st, ct = math.sin(theta), math.cos(theta)
                nx, ny, nz = sp * ct, cp, sp * st
                pos.append((nx * radius + ox, ny * radius + oy, nz * radius + oz))
                norm.append((nx, ny, nz))
        stride = segments + 1
        for r in range(rings):
            for s in range(segments):
                a = r * stride + s
                b = a + stride
                idx.extend([a, a + 1, b, a + 1, b + 1, b])
        self.primitives.append((pos, norm, idx, mat, name))

    def _build_gltf_and_bin(self):
        bin_buf = bytearray()
        buffer_views = []
        accessors = []
        meshes = []
        nodes = []

        def append_bytes(raw: bytes, target: int) -> int:
            while len(bin_buf) % 4 != 0:
                bin_buf.append(0)
            offset = len(bin_buf)
            bin_buf.extend(raw)
            bv_idx = len(buffer_views)
            buffer_views.append({
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(raw),
                "target": target,
            })
            return bv_idx

        for prim_i, (pos, norm, idx, mat_idx, name) in enumerate(self.primitives):
            pos_bytes = b"".join(struct.pack("<fff", *p) for p in pos)
            norm_bytes = b"".join(struct.pack("<fff", *n) for n in norm)
            use_u32 = len(pos) > 65535
            idx_bytes = b"".join(struct.pack("<I" if use_u32 else "<H", i) for i in idx)

            min_xyz = [min(p[k] for p in pos) for k in range(3)]
            max_xyz = [max(p[k] for p in pos) for k in range(3)]

            bv_pos = append_bytes(pos_bytes, 34962)
            bv_norm = append_bytes(norm_bytes, 34962)
            bv_idx = append_bytes(idx_bytes, 34963)

            acc_pos = len(accessors)
            accessors.append({
                "bufferView": bv_pos,
                "componentType": 5126,
                "count": len(pos),
                "type": "VEC3",
                "min": min_xyz,
                "max": max_xyz,
            })
            acc_norm = len(accessors)
            accessors.append({
                "bufferView": bv_norm,
                "componentType": 5126,
                "count": len(norm),
                "type": "VEC3",
            })
            acc_idx = len(accessors)
            accessors.append({
                "bufferView": bv_idx,
                "componentType": 5125 if use_u32 else 5123,
                "count": len(idx),
                "type": "SCALAR",
            })

            mesh_idx = len(meshes)
            meshes.append({
                "name": name,
                "primitives": [{
                    "attributes": {"POSITION": acc_pos, "NORMAL": acc_norm},
                    "indices": acc_idx,
                    "material": mat_idx,
                }],
            })
            nodes.append({"name": name, "mesh": mesh_idx})

        while len(bin_buf) % 4 != 0:
            bin_buf.append(0)

        gltf = {
            "asset": {"version": "2.0", "generator": "VR Learning Exhibition Asset Builder"},
            "scene": 0,
            "scenes": [{"nodes": list(range(len(nodes)))}],
            "nodes": nodes,
            "meshes": meshes,
            "materials": self.materials,
            "buffers": [{"byteLength": len(bin_buf)}],
            "bufferViews": buffer_views,
            "accessors": accessors,
        }
        return gltf, bytes(bin_buf)

    def write_glb(self, path: str) -> None:
        gltf, bin_bytes = self._build_gltf_and_bin()
        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        while len(json_bytes) % 4 != 0:
            json_bytes += b" "

        total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
        header = struct.pack("<III", 0x46546C67, 2, total_len)
        chunk0 = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
        chunk1 = struct.pack("<II", len(bin_bytes), 0x004E4942) + bin_bytes
        with open(path, "wb") as f:
            f.write(header + chunk0 + chunk1)

    def write_gltf_embedded(self, path: str) -> None:
        gltf, bin_bytes = self._build_gltf_and_bin()
        b64 = base64.b64encode(bin_bytes).decode("ascii")
        gltf["buffers"][0]["uri"] = f"data:application/octet-stream;base64,{b64}"
        with open(path, "w", encoding="utf-8") as f:
            json.dump(gltf, f, indent=2)


def build_models() -> None:
    os.makedirs(MODELS_DIR, exist_ok=True)

    # 1. Modern House
    m = MeshBuilder()
    m_base = m.add_material("ConcreteBase", (0.28, 0.32, 0.38, 1.0), 0.1, 0.8)
    m_wall = m.add_material("StuccoWall", (0.92, 0.94, 0.97, 1.0), 0.05, 0.7)
    m_roof = m.add_material("SlateRoof", (0.14, 0.24, 0.42, 1.0), 0.25, 0.45)
    m_glass = m.add_material("CyanGlass", (0.15, 0.75, 0.92, 1.0), 0.6, 0.15, (0.04, 0.22, 0.32))
    m_wood = m.add_material("TimberDoor", (0.62, 0.36, 0.18, 1.0), 0.05, 0.65)
    m.add_box((2.4, 0.18, 1.9), (0, 0.09, 0), m_base, "Foundation")
    m.add_box((2.1, 1.05, 1.5), (0, 0.7, 0), m_wall, "MainWalls")
    m.add_box((1.05, 0.55, 1.25), (0.55, 1.45, 0.05), m_wall, "UpperLoft")
    m.add_box((2.35, 0.12, 1.75), (0, 1.26, 0), m_roof, "LowerRoof")
    m.add_box((1.22, 0.12, 1.42), (0.55, 1.76, 0.05), m_roof, "UpperRoof")
    m.add_box((0.36, 0.72, 0.08), (-0.42, 0.54, 0.76), m_wood, "FrontDoor")
    m.add_box((0.72, 0.48, 0.06), (0.45, 0.72, 0.76), m_glass, "LivingWindow")
    m.add_box((0.68, 0.34, 0.06), (0.55, 1.48, 0.68), m_glass, "LoftWindow")
    m.add_box((0.22, 0.55, 0.22), (-0.65, 1.52, -0.35), m_base, "Chimney")
    m.write_glb(os.path.join(MODELS_DIR, "modern-house.glb"))

    # 2. Spaceship
    m = MeshBuilder()
    m_hull = m.add_material("TitaniumHull", (0.82, 0.87, 0.94, 1.0), 0.75, 0.28)
    m_trim = m.add_material("CobaltTrim", (0.18, 0.38, 0.85, 1.0), 0.6, 0.35)
    m_canopy = m.add_material("CockpitGlass", (0.08, 0.82, 0.95, 1.0), 0.8, 0.12, (0.03, 0.25, 0.35))
    m_glow = m.add_material("IonThruster", (0.35, 0.92, 1.0, 1.0), 0.2, 0.2, (0.15, 0.75, 0.98))
    m.add_cylinder(0.38, 0.28, 1.55, 18, (0, 0.7, 0), m_hull, "Fuselage")
    m.add_cone_or_prism(0.28, 0.65, 18, (0, 1.8, 0), 0.0, m_trim, "NoseCone")
    m.add_uv_sphere(0.24, 10, 18, (0, 1.12, 0.22), m_canopy, "CockpitCanopy")
    m.add_box((1.9, 0.08, 0.55), (0, 0.48, -0.04), m_trim, "MainWings")
    m.add_cylinder(0.14, 0.14, 0.72, 12, (-0.72, 0.45, -0.08), m_hull, "PortEngine")
    m.add_cylinder(0.14, 0.14, 0.72, 12, (0.72, 0.45, -0.08), m_hull, "StarboardEngine")
    m.add_uv_sphere(0.12, 8, 12, (-0.72, 0.06, -0.08), m_glow, "PortThrusterGlow")
    m.add_uv_sphere(0.12, 8, 12, (0.72, 0.06, -0.08), m_glow, "StarboardThrusterGlow")
    m.add_box((0.08, 0.52, 0.44), (0, 0.42, -0.36), m_trim, "DorsalFin")
    m.write_glb(os.path.join(MODELS_DIR, "spaceship.glb"))

    # 3. Monument
    m = MeshBuilder()
    m_stone = m.add_material("MarbleStone", (0.88, 0.89, 0.92, 1.0), 0.08, 0.55)
    m_dark = m.add_material("BasaltPlinth", (0.18, 0.22, 0.3, 1.0), 0.15, 0.65)
    m_gold = m.add_material("GoldCap", (0.96, 0.72, 0.16, 1.0), 0.85, 0.22, (0.18, 0.12, 0.02))
    m.add_box((2.2, 0.2, 2.2), (0, 0.1, 0), m_dark, "Step1")
    m.add_box((1.65, 0.2, 1.65), (0, 0.3, 0), m_stone, "Step2")
    m.add_box((1.1, 0.25, 1.1), (0, 0.52, 0), m_dark, "Pedestal")
    m.add_cylinder(0.36, 0.22, 1.55, 4, (0, 1.42, 0), m_stone, "ObeliskShaft")
    m.add_cone_or_prism(0.22, 0.42, 4, (0, 2.4, 0), 0.0, m_gold, "GoldenPyramidion")
    for sx in (-0.82, 0.82):
        for sz in (-0.82, 0.82):
            m.add_cylinder(0.08, 0.08, 0.75, 10, (sx, 0.62, sz), m_stone, "CornerBollard")
    m.write_glb(os.path.join(MODELS_DIR, "monument.glb"))

    # 4. Architectural Pavilion
    m = MeshBuilder()
    m_floor = m.add_material("GraniteFloor", (0.24, 0.28, 0.36, 1.0), 0.12, 0.65)
    m_pillar = m.add_material("WhiteColumn", (0.93, 0.95, 0.98, 1.0), 0.08, 0.45)
    m_accent = m.add_material("CyanArch", (0.06, 0.72, 0.86, 1.0), 0.55, 0.28, (0.02, 0.16, 0.22))
    m.add_cylinder(1.25, 1.25, 0.18, 24, (0, 0.09, 0), m_floor, "CircularBase")
    for i in range(6):
        ang = (2.0 * math.pi * i) / 6.0
        m.add_cylinder(0.09, 0.09, 1.35, 12, (math.cos(ang) * 0.95, 0.85, math.sin(ang) * 0.95), m_pillar, f"Column{i}")
    m.add_cylinder(1.18, 1.18, 0.14, 24, (0, 1.58, 0), m_pillar, "RoofRing")
    m.add_uv_sphere(0.75, 10, 20, (0, 1.65, 0), m_accent, "CentralDome")
    m.write_glb(os.path.join(MODELS_DIR, "arch-pavilion.glb"))

    # 5. Optimization Comparison Models (Low-poly vs High-poly spheres)
    m_low = MeshBuilder()
    ml = m_low.add_material("OptimizedCyan", (0.06, 0.72, 0.84, 1.0), 0.3, 0.4)
    m_low.add_uv_sphere(0.65, 8, 12, (0, 0.7, 0), ml, "LowPolySphere")
    m_low.write_glb(os.path.join(MODELS_DIR, "sphere-lowpoly.glb"))

    m_high = MeshBuilder()
    mh = m_high.add_material("HeavyPurple", (0.55, 0.36, 0.96, 1.0), 0.3, 0.4)
    m_high.add_uv_sphere(0.65, 64, 96, (0, 0.7, 0), mh, "HighPolySphere")
    m_high.write_glb(os.path.join(MODELS_DIR, "sphere-highpoly.glb"))

    # 6. Sample GLTF (embedded JSON) for upload testing
    m_bot = MeshBuilder()
    mb = m_bot.add_material("BotAlloy", (0.23, 0.51, 0.96, 1.0), 0.65, 0.35)
    me = m_bot.add_material("BotEye", (0.13, 0.83, 0.93, 1.0), 0.2, 0.2, (0.1, 0.6, 0.75))
    m_bot.add_box((0.7, 0.8, 0.5), (0, 0.8, 0), mb, "Torso")
    m_bot.add_box((0.52, 0.45, 0.45), (0, 1.5, 0), mb, "Head")
    m_bot.add_uv_sphere(0.08, 8, 12, (-0.12, 1.52, 0.22), me, "LeftEye")
    m_bot.add_uv_sphere(0.08, 8, 12, (0.12, 1.52, 0.22), me, "RightEye")
    m_bot.add_cylinder(0.1, 0.1, 0.6, 10, (-0.2, 0.3, 0), mb, "LeftLeg")
    m_bot.add_cylinder(0.1, 0.1, 0.6, 10, (0.2, 0.3, 0), mb, "RightLeg")
    m_bot.write_gltf_embedded(os.path.join(MODELS_DIR, "sample-robot.gltf"))


if __name__ == "__main__":
    generate_artworks_and_textures()
    build_models()
    print("Generated artworks, textures, and GLB/GLTF models successfully.")
