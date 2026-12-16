"""
P0-0 · 从矢量 PDF 提取轴网与墙线

背景：孙士坤-Z.pdf 是 A3 横排的矢量 CAD 出图（每页 4.4–4.7 万条绘制路径、无文本层），
不是扫描栅格。因此墙线/轴线可以按坐标精确提取，不需要人工描摹像素。

用法（需要 pymupdf）：
    python scripts/extract_plan.py              # 输出 src/data/plan-extract.json
    python scripts/extract_plan.py --report     # 只打印核对报告

依赖安装（无可用 pip 时）：
    uv venv .venv && uv pip install --python .venv/Scripts/python.exe --no-deps pymupdf

提取策略（两次踩坑后的定稿）：
  1. 轴线气泡可以可靠识别（近圆闭合路径、直径 21.4pt、约 37 段折线），
     但**气泡圆心并不总在轴线上**：部分轴（1–6 方向的 5、6 轴）圆心外偏约 10.8pt，
     直接读圆心会把 3,800/600 误读成 3,400/1,400。
  2. 所以气泡只当"锚点"：对每个圆心，在 ±15pt 内找**加权长度最大**的直线簇作为真正轴线。
  3. A–F 的补充轴 E 只出现在图纸单侧；必须取**上下两排气泡的并集**才不丢轴，
     否则会把 E 当成 D，把 2,100 误读成 2,700。
  4. 比例用 1–6 总跨标定，再逐段与台账尺寸链比对，误差应 ≤5mm。

坐标约定：
    PDF 图面坐标 (pt, y 向下)：
      x  →  A–F 方向（进深 13,600）
      y  →  1–6 方向（开间 11,700）
    模型坐标 (m)：
      model_x = (y_pt - y_axis1) / scale
      model_z = (x_pt - x_axisA) / scale
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "孙士坤-Z.pdf"
OUT = ROOT / "src" / "data" / "plan-extract.json"

# 已确认的尺寸链（docs/DRAWING_DIMENSIONS.md，本脚本负责逐段复核）
CHAIN_16 = [800, 3500, 3000, 3800, 600]        # 1–2 … 5–6，合计 11,700
CHAIN_AF = [1800, 5000, 2100, 600, 4100]       # A–B … E–F，合计 13,600（E 在 D 外 600）

SPAN_16 = sum(CHAIN_16) / 1000.0
SPAN_AF = sum(CHAIN_AF) / 1000.0

MIN_SEG_PT = 14.0            # 短于此视为文字轮廓/填充线
BUBBLE_SIZE = (17.0, 26.0)   # 轴线气泡直径范围
BUBBLE_SEGS = (28, 48)       # 圆用这么多短线段绘制
SNAP_TOL = 15.0              # 气泡圆心到轴线的最大偏移
CLUSTER_TOL = 1.2
WALL_PAIR = (5.4, 7.6)       # 240 外墙的双线间距（pt）；实测 6.5pt ≈ 241mm
MIN_OVERLAP = 40.0           # 配对成墙所需的最小投影重叠（pt，约 1.5m）

FLOOR_PAGES = {5: "F1", 6: "F2", 7: "F3", 4: "B1"}


def segments(page):
    """轴对齐线段：(orient, 固定坐标, 起点, 终点, 线宽)"""
    out = []
    for path in page.get_drawings():
        w = path.get("width") or 0.0
        for item in path["items"]:
            if item[0] != "l":
                continue
            a, b = item[1], item[2]
            dx, dy = abs(b.x - a.x), abs(b.y - a.y)
            if max(dx, dy) < MIN_SEG_PT:
                continue
            if dx > 0.6 and dy > 0.6:
                continue
            if dy <= 0.6:
                out.append(("H", (a.y + b.y) / 2, min(a.x, b.x), max(a.x, b.x), w))
            else:
                out.append(("V", (a.x + b.x) / 2, min(a.y, b.y), max(a.y, b.y), w))
    return out


def line_clusters(segs, orient, tol=CLUSTER_TOL):
    """按固定坐标聚类，位置用长度加权，返回 [{pos, w}]"""
    items = sorted([s for s in segs if s[0] == orient], key=lambda s: s[1])
    groups, cur = [], []
    for s in items:
        if cur and s[1] - cur[-1][1] > tol:
            groups.append(cur)
            cur = []
        cur.append(s)
    if cur:
        groups.append(cur)
    res = []
    for g in groups:
        wsum = sum(s[3] - s[2] for s in g)
        pos = sum(s[1] * (s[3] - s[2]) for s in g) / wsum if wsum else g[0][1]
        res.append({"pos": pos, "w": wsum})
    return res


def bubbles(page):
    """轴线气泡（近圆闭合路径）的圆心"""
    out = []
    for path in page.get_drawings():
        r = path["rect"]
        w, h = r.width, r.height
        if not (BUBBLE_SIZE[0] <= w <= BUBBLE_SIZE[1] and BUBBLE_SIZE[0] <= h <= BUBBLE_SIZE[1]):
            continue
        if abs(w - h) > 1.5:
            continue
        n = sum(1 for it in path["items"] if it[0] == "l")
        if BUBBLE_SEGS[0] <= n <= BUBBLE_SEGS[1]:
            out.append((r.x0 + w / 2, r.y0 + h / 2))
    return out


def snap(value, clusters, tol=SNAP_TOL):
    """气泡圆心 → ±tol 内加权长度最大的直线簇（不是最近的簇：墙边线往往更近但更短）"""
    cands = [c for c in clusters if abs(c["pos"] - value) <= tol]
    if not cands:
        return None
    return max(cands, key=lambda c: c["w"])["pos"]


def side_groups(bs):
    """气泡分成左/右两列与上/下两排"""
    xs = sorted(b[0] for b in bs)
    ys = sorted(b[1] for b in bs)
    left = [b for b in bs if b[0] < xs[0] + 40]
    right = [b for b in bs if b[0] > xs[-1] - 40]
    top = [b for b in bs if b[1] < ys[0] + 40]
    bottom = [b for b in bs if b[1] > ys[-1] - 40]
    return left, right, top, bottom


def axis_values(bs, clusters, idx):
    vals = sorted(v for v in (snap(b[idx], clusters) for b in bs) if v is not None)
    out = []
    for v in vals:
        if not out or v - out[-1] > 1.0:
            out.append(v)
    return out


def fit_chain(pts, chain_mm, scale):
    """与已知尺寸链逐段比对"""
    if not pts or len(pts) < 2:
        return None
    spans = [round((pts[i + 1] - pts[i]) / scale * 1000) for i in range(len(pts) - 1)]
    expected = list(chain_mm)
    err = None
    if len(spans) == len(expected):
        err = max(abs(a - b) for a, b in zip(spans, expected))
    return {"pts_pt": [round(p, 1) for p in pts], "spans_mm": spans,
            "expected_mm": expected, "max_err_mm": err}


def pair_walls(segs, orient, scale):
    """相距约 240mm 且投影重叠的平行线 → 一段墙（取墙中线）"""
    items = sorted([s for s in segs if s[0] == orient], key=lambda s: s[1])
    walls, used = [], set()
    for i, s1 in enumerate(items):
        if i in used:
            continue
        best = None
        for j in range(i + 1, len(items)):
            if j in used:
                continue
            d = items[j][1] - s1[1]
            if d < WALL_PAIR[0]:
                continue
            if d > WALL_PAIR[1]:
                break
            overlap = min(s1[3], items[j][3]) - max(s1[2], items[j][2])
            if overlap < MIN_OVERLAP:
                continue
            if best is None or overlap > best[2]:
                best = (j, d, overlap)
        if best is None:
            continue
        j, d, _ = best
        s2 = items[j]
        used.update({i, j})
        a, b = max(s1[2], s2[2]), min(s1[3], s2[3])
        walls.append({"o": orient, "c": (s1[1] + s2[1]) / 2,
                      "t": round(d / scale, 3), "a": a, "b": b,
                      "len": round((b - a) / scale, 3)})
    return walls


def extract(doc, page_no, floor_id):
    page = doc[page_no - 1]
    segs = segments(page)
    hs = line_clusters(segs, "H")
    vs = line_clusters(segs, "V")
    left, right, top, bottom = side_groups(bubbles(page))

    y_vals = axis_values(left + right, hs, 1)      # 1–6 轴线（y）
    x_vals = axis_values(top + bottom, vs, 0)      # A–F 轴线（x），两排取并集保住 E

    if len(y_vals) < 2:
        raise RuntimeError(f"p{page_no}: 找不到 1–6 轴线")
    scale = (y_vals[-1] - y_vals[0]) / SPAN_16

    x0 = x_vals[0] if x_vals else 0.0
    xlast = x_vals[-1] if x_vals else 0.0
    y0, ylast = y_vals[0], y_vals[-1]

    walls = []
    for w in pair_walls(segs, "H", scale) + pair_walls(segs, "V", scale):
        if w["o"] == "H":
            # 图面水平线：固定 y（→ model_x），沿 x 展开（→ model_z）
            # 所以它是一道沿 z 走向的墙，固定的是 model_x。
            if not (x0 - 15 <= w["a"] and w["b"] <= xlast + 15):
                continue
            if not (y0 - 15 <= w["c"] <= ylast + 15):
                continue
            walls.append({"orient": "z",
                          "x": round((w["c"] - y0) / scale, 3),
                          "z0": round((w["a"] - x0) / scale, 3),
                          "z1": round((w["b"] - x0) / scale, 3),
                          "t": w["t"], "len": w["len"]})
        else:
            # 图面竖直线：固定 x（→ model_z），沿 y 展开（→ model_x）
            if not (y0 - 15 <= w["a"] and w["b"] <= ylast + 15):
                continue
            if not (x0 - 15 <= w["c"] <= xlast + 15):
                continue
            walls.append({"orient": "x",
                          "z": round((w["c"] - x0) / scale, 3),
                          "x0": round((w["a"] - y0) / scale, 3),
                          "x1": round((w["b"] - y0) / scale, 3),
                          "t": w["t"], "len": w["len"]})

    return {
        "page": page_no, "floorId": floor_id,
        "scalePtPerM": round(scale, 3),
        "origin": {"x_pt": round(x0, 2), "y_pt": round(y0, 2)},
        "axis16": fit_chain(y_vals, CHAIN_16, scale),
        "axisAF": fit_chain(x_vals, CHAIN_AF, scale),
        "wallCount": len(walls),
        "walls": walls,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", action="store_true", help="只打印报告，不写文件")
    args = ap.parse_args()

    doc = pymupdf.open(PDF)
    floors, ok = [], True
    for page_no, floor_id in FLOOR_PAGES.items():
        info = extract(doc, page_no, floor_id)
        floors.append(info)
        print(f"\n=== {floor_id} (p{page_no})   scale={info['scalePtPerM']} pt/m   墙={info['wallCount']}")
        for key, label in (("axis16", "1–6"), ("axisAF", "A–F")):
            ch = info[key]
            if not ch:
                print(f"  {label}: 未识别")
                ok = False
                continue
            err = ch["max_err_mm"]
            good = err is not None and err <= 5
            ok = ok and good
            print(f"  {label}: {ch['spans_mm']}")
            print(f"       期望 {ch['expected_mm']}  max_err={err}mm  {'OK' if good else 'CHECK'}")

    print("\n" + ("全部楼层轴网核对通过 (±5mm)" if ok else "有楼层需检查"))
    if not args.report:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps({"floors": floors}, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"写入 {OUT}")


if __name__ == "__main__":
    main()