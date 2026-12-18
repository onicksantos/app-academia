"""Gera ícones do launcher Android e a tela de abertura (substitui o logo padrão do Capacitor)."""
from pathlib import Path
from PIL import Image, ImageDraw

RES = Path(__file__).resolve().parent.parent / "android" / "app" / "src" / "main" / "res"
BG = (15, 17, 21, 255)
ORANGE = (255, 122, 26, 255)
GOLD = (255, 212, 59, 255)

DENSITY = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def dumbbell(img: Image.Image, cx: float, cy: float, width: float) -> None:
    d = ImageDraw.Draw(img)
    u = width / 20

    def rect(x0, y0, x1, y1, color, r):
        d.rounded_rectangle([cx + x0 * u, cy + y0 * u, cx + x1 * u, cy + y1 * u], radius=r * u, fill=color)

    rect(-7, -0.9, 7, 0.9, ORANGE, 0.5)
    rect(-8.6, -5, -6.2, 5, ORANGE, 1)
    rect(6.2, -5, 8.6, 5, ORANGE, 1)
    rect(-10.4, -3.2, -8.9, 3.2, ORANGE, 0.7)
    rect(8.9, -3.2, 10.4, 3.2, ORANGE, 0.7)
    d.ellipse([cx - 1.9 * u, cy - 7.4 * u, cx + 1.9 * u, cy - 3.6 * u], fill=GOLD)


def render(w: int, h: int, bg, scale: float, shape: str = "full") -> Image.Image:
    ss = 4
    img = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if shape == "full":
        d.rectangle([0, 0, w * ss, h * ss], fill=bg)
    elif shape == "rounded":
        d.rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], radius=int(w * ss * 0.22), fill=bg)
    elif shape == "circle":
        d.ellipse([0, 0, w * ss - 1, h * ss - 1], fill=bg)
    dumbbell(img, w * ss / 2, h * ss / 2, min(w, h) * ss * scale)
    return img.resize((w, h), Image.LANCZOS)


def main() -> None:
    for name, k in DENSITY.items():
        folder = RES / f"mipmap-{name}"
        legacy = round(48 * k)
        fg = round(108 * k)
        render(legacy, legacy, BG, 0.78, "rounded").save(folder / "ic_launcher.png")
        render(legacy, legacy, BG, 0.70, "circle").save(folder / "ic_launcher_round.png")
        # ícone adaptativo: 108dp, conteúdo dentro da zona segura central de 66dp
        render(fg, fg, None, 0.50, "none").save(folder / "ic_launcher_foreground.png")

    for splash in RES.glob("drawable*/splash.png"):
        w, h = Image.open(splash).size
        render(w, h, BG, 0.30, "full").convert("RGB").save(splash)

    (RES / "values" / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F1115</color>\n</resources>\n',
        encoding="utf-8",
    )
    print("ícones e splash gerados")


if __name__ == "__main__":
    main()
