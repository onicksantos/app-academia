"""Linha do tempo densa (1 quadro a cada 0,5 s) de vídeos escolhidos, para marcar o trecho de execução à mão.

Uso: python -I tools/video_timeline.py <pasta_videos> <pasta_saida> id1 id2 ...
"""
import sys
from pathlib import Path

import cv2
import numpy as np

SRC, OUT, IDS = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
OUT.mkdir(parents=True, exist_ok=True)
STEP, COLS, TW, TH = 0.5, 16, 120, 68

for vid in IDS:
    path = next(SRC.glob(f"{vid}.*"))
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    every = max(1, round(fps * STEP))
    thumbs, i = [], 0
    while cap.grab():
        if i % every == 0:
            ok, f = cap.retrieve()
            if not ok:
                break
            th = cv2.resize(f, (TW, TH))
            cv2.putText(th, f"{i / fps:.1f}", (3, TH - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1, cv2.LINE_AA)
            thumbs.append(th)
        i += 1
    cap.release()
    rows = []
    for k in range(0, len(thumbs), COLS):
        chunk = thumbs[k:k + COLS]
        chunk += [np.zeros((TH, TW, 3), np.uint8)] * (COLS - len(chunk))
        rows.append(np.hstack(chunk))
    head = np.zeros((18, COLS * TW, 3), np.uint8)
    cv2.putText(head, vid, (4, 13), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(str(OUT / f"tl_{vid}.jpg"), np.vstack([head] + rows), [cv2.IMWRITE_JPEG_QUALITY, 80])
    print(vid, len(thumbs))
