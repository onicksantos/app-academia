"""Escolhe o trecho de execução de cada vídeo (um plano contínuo, sem intro parada) e monta folhas para conferência.

Uso: python -I tools/video_segments.py <pasta_videos> <videos.json> <pasta_saida> [overrides.json]
overrides.json: {"id": [inicio, fim]} força o trecho de um vídeo (segundos).
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

SRC, LIST, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
OVR = json.loads(Path(sys.argv[4]).read_text(encoding="utf-8")) if len(sys.argv) > 4 else {}
OUT.mkdir(parents=True, exist_ok=True)
STEP = 0.2
MAX_LEN = 12.0
MIN_LEN = 3.0
COLS, TW, TH = 10, 192, 108


def sample(path: Path):
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    every = max(1, round(fps * STEP))
    t, hist, gray, thumbs, i = [], [], [], [], 0
    while cap.grab():
        if i % every == 0:
            ok, f = cap.retrieve()
            if not ok:
                break
            s = cv2.resize(f, (192, int(192 * f.shape[0] / f.shape[1])))
            hsv = cv2.cvtColor(s, cv2.COLOR_BGR2HSV)
            h = cv2.calcHist([hsv], [0, 1], None, [24, 16], [0, 180, 0, 256])
            hist.append(cv2.normalize(h, h).flatten())
            gray.append(cv2.GaussianBlur(cv2.cvtColor(s, cv2.COLOR_BGR2GRAY), (5, 5), 0).astype(np.float32))
            thumbs.append(s)
            t.append(i / fps)
        i += 1
    cap.release()
    return np.array(t), hist, gray, thumbs, i / fps


def segment(t, hist, gray, dur):
    n = len(t)
    cut = np.zeros(n, bool)
    motion = np.zeros(n)
    for k in range(1, n):
        corr = cv2.compareHist(hist[k - 1], hist[k], cv2.HISTCMP_CORREL)
        motion[k] = float(np.mean(np.abs(gray[k] - gray[k - 1])))
        cut[k] = corr < 0.7
    med = np.median(motion[1:]) if n > 1 else 0
    # troca de câmera = pico isolado: bem acima da mediana e dos vizinhos
    for k in range(1, n):
        nb = max(motion[k - 1] if k > 1 else 0, motion[k + 1] if k + 1 < n else 0)
        if motion[k] > max(2.5 * med, 3.0) and motion[k] > 1.8 * nb:
            cut[k] = True
    motion[cut] = 0
    # planos contínuos
    bounds = [0] + [k for k in range(n) if cut[k]] + [n]
    shots = [(a, b) for a, b in zip(bounds, bounds[1:]) if b - a >= 2]
    sm = np.convolve(motion, np.ones(5) / 5, mode="same")
    best = None
    for a, b in shots:
        seg = sm[a + 1:b]
        if len(seg) == 0:
            continue
        thr = 0.45 * np.percentile(seg, 85)
        active = seg > thr
        # maior sequência ativa, tolerando buracos curtos (pausa no topo/fundo da repetição)
        run_s, gap, cur_s, best_run = None, 0, None, (0, 0)
        for j, on in enumerate(active):
            if on:
                if cur_s is None:
                    cur_s = j
                gap = 0
                end = j
                if end - cur_s > best_run[1] - best_run[0]:
                    best_run = (cur_s, end)
            else:
                gap += 1
                if gap > 6:
                    cur_s = None
        s, e = a + 1 + best_run[0], a + 1 + best_run[1]
        length = t[min(e, n - 1)] - t[s]
        score = length * (1.0 + 0.15 * (seg.mean() > 0))
        if best is None or score > best[0]:
            best = (score, t[s], min(t[min(e, n - 1)] + STEP, dur))
    if best is None or best[2] - best[1] < MIN_LEN:
        # fallback: plano mais longo inteiro
        a, b = max(shots, key=lambda x: x[1] - x[0]) if shots else (0, n)
        return float(t[a]), float(min(t[b - 1] + STEP, dur)), [float(t[k]) for k in range(n) if cut[k]]
    s, e = best[1], best[2]
    if e - s > MAX_LEN:
        e = s + MAX_LEN
    return float(s), float(e), [float(t[k]) for k in range(n) if cut[k]]


def row(vid_id, name, t, thumbs, s, e, dur, cuts):
    r = np.zeros((TH + 22, COLS * TW, 3), np.uint8)
    for k in range(COLS):
        tt = s + (e - s) * (k + 0.5) / COLS
        idx = int(np.argmin(np.abs(t - tt)))
        th = cv2.resize(thumbs[idx], (TW, TH))
        r[22:, k * TW:(k + 1) * TW] = th
        cv2.putText(r, f"{tt:.1f}", (k * TW + 4, 22 + TH - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 255), 1, cv2.LINE_AA)
    label = f"{vid_id} | trecho {s:.1f}-{e:.1f}s de {dur:.1f}s | cortes {','.join(f'{c:.1f}' for c in cuts)}"
    cv2.putText(r, label.encode("ascii", "replace").decode()[:140], (4, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
    return r


def main():
    items = json.loads(LIST.read_text(encoding="utf-8"))
    segs, rows = {}, []
    for vid_id, name, _ in items:
        path = next(SRC.glob(f"{vid_id}.*"))
        t, hist, gray, thumbs, dur = sample(path)
        s, e, cuts = segment(t, hist, gray, dur)
        if vid_id in OVR:
            s, e = OVR[vid_id]
        segs[vid_id] = [round(s, 2), round(e, 2)]
        rows.append(row(vid_id, name, t, thumbs, s, e, dur, cuts))
        print(vid_id, segs[vid_id], round(dur, 1), "cortes:", [round(c, 1) for c in cuts], flush=True)
    for k in range(0, len(rows), 8):
        cv2.imwrite(str(OUT / f"seg_{k // 8:02d}.jpg"), np.vstack(rows[k:k + 8]), [cv2.IMWRITE_JPEG_QUALITY, 78])
    (OUT / "segments.json").write_text(json.dumps(segs, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
