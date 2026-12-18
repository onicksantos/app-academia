"""Gera os ícones PNG do app (halter laranja em fundo escuro)."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "icons"
BG = (15, 17, 21, 255)
ORANGE = (255, 122, 26, 255)
GOLD = (255, 212, 59, 255)


def draw_icon(size: int, maskable: bool) -> Image.Image:
    s = size * 4  # supersampling
    img = Image.new("RGBA", (s, s), BG)
    d = ImageDraw.Draw(img)
    if not maskable:
        img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=BG)
    scale = 0.62 if maskable else 0.78
    cx = cy = s / 2
    w = s * scale
    u = w / 20  # unidade

    def rect(x0, y0, x1, y1, color, r):
        d.rounded_rectangle([cx + x0 * u, cy + y0 * u, cx + x1 * u, cy + y1 * u], radius=r * u, fill=color)

    rect(-7, -0.9, 7, 0.9, ORANGE, 0.5)          # barra
    rect(-8.6, -5, -6.2, 5, ORANGE, 1)            # anilha grande esq
    rect(6.2, -5, 8.6, 5, ORANGE, 1)              # anilha grande dir
    rect(-10.4, -3.2, -8.9, 3.2, ORANGE, 0.7)     # anilha pequena esq
    rect(8.9, -3.2, 10.4, 3.2, ORANGE, 0.7)       # anilha pequena dir
    d.ellipse([cx - 1.9 * u, cy - 7.4 * u, cx + 1.9 * u, cy - 3.6 * u], fill=GOLD)  # "PR" estrela/brilho
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    draw_icon(192, False).save(OUT / "icon-192.png")
    draw_icon(512, False).save(OUT / "icon-512.png")
    draw_icon(512, True).save(OUT / "icon-maskable-512.png")
    print("ok", sorted(p.name for p in OUT.iterdir()))
