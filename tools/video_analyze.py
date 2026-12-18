"""Analisa os vídeos baixados do wger: perfil de movimento e folhas de miniaturas para escolher o trecho de execução.

Uso: python -I tools/video_analyze.py <pasta_videos> <videos.json> <pasta_saida>
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

SRC, LIST, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
OUT.mkdir(parents=True, exist_ok=True)
STEP = 0.25  # segundos entre amostras de movimento
COLS = 12
TW, TH = 160, 90


def profile(path: Path):
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    dur = n / fps
    w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    every = max(1, round(fps * STEP))
    prev, motion, frames, i = None, [], [], 0
    while True:
        ok = cap.grab()
        if not ok:
            break
        if i % every == 0:
            ok, f = cap.retrieve()
            if not ok:
                break
            small = cv2.resize(f, (160, int(160 * f.shape[0] / f.shape[1])))
            g = cv2.GaussianBlur(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY), (5, 5), 0).astype(np.float32)
            motion.append(0.0 if prev is None else float(np.mean(np.abs(g - prev))))
            prev = g
            frames.append((i / fps, cv2.resize(f, (320, int(320 * f.shape[0] / f.shape[1])))))
        i += 1
    cap.release()
    return dict(dur=dur, fps=fps, w=w, h=h, motion=motion, frames=frames)


def sheet_row(vid_id, name, p):
    dur = p["dur"]
    times = [dur * (k + 0.5) / COLS for k in range(COLS)]
    row = np.zeros((TH + 60, COLS * TW, 3), np.uint8)
    for k, t in enumerate(times):
        idx = min(range(len(p["frames"])), key=lambda j: abs(p["frames"][j][0] - t))
        f = p["frames"][idx][1]
        th = cv2.resize(f, (TW, int(TW * f.shape[0] / f.shape[1])))
        th = th[:TH] if th.shape[0] >= TH else cv2.copyMakeBorder(th, 0, TH - th.shape[0], 0, 0, cv2.BORDER_CONSTANT)
        row[20:20 + TH, k * TW:(k + 1) * TW] = th
        cv2.putText(row, f"{t:.1f}s", (k * TW + 4, 20 + TH - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 255), 1, cv2.LINE_AA)
    cv2.putText(row, f"{vid_id}  ({dur:.1f}s)  {name}"[:110].encode("ascii", "replace").decode(), (4, 15),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
    # gráfico de movimento ao longo do vídeo
    m = np.array(p["motion"]) if p["motion"] else np.zeros(1)
    top = 20 + TH + 4
    gh = 32
    mx = max(m.max(), 1e-6)
    W = COLS * TW
    pts = [(int(j / max(len(m) - 1, 1) * (W - 1)), int(top + gh - m[j] / mx * gh)) for j in range(len(m))]
    for a, b in zip(pts, pts[1:]):
        cv2.line(row, a, b, (80, 160, 255), 1)
    for s in range(int(dur) + 1):
        x = int(s / dur * (W - 1))
        cv2.line(row, (x, top + gh), (x, top + gh + 3), (200, 200, 200), 1)
    return row


def main():
    items = json.loads(LIST.read_text(encoding="utf-8"))
    report, rows = {}, []
    for vid_id, name, url in items:
        path = next(SRC.glob(f"{vid_id}.*"), None)
        if not path:
            report[vid_id] = {"error": "missing"}
            continue
        p = profile(path)
        report[vid_id] = {"dur": round(p["dur"], 2), "w": p["w"], "h": p["h"], "fps": round(p["fps"], 2),
                          "motion": [round(x, 2) for x in p["motion"]]}
        rows.append(sheet_row(vid_id, name, p))
        print(vid_id, round(p["dur"], 1), p["w"], p["h"], flush=True)
    for k in range(0, len(rows), 7):
        cv2.imwrite(str(OUT / f"sheet_{k // 7:02d}.jpg"), np.vstack(rows[k:k + 7]), [cv2.IMWRITE_JPEG_QUALITY, 80])
    (OUT / "report.json").write_text(json.dumps(report), encoding="utf-8")


if __name__ == "__main__":
    main()
