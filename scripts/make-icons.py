"""Generate shadeisnotphone icons from the DeepestSeek portrait reference."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
REF = ASSETS / "deepestseek-ref.jpg"


def rounded_mask(size, radius):
    mask = Image.new("L", (size * 2, size * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size * 2 - 1, size * 2 - 1], radius=radius * 2, fill=255)
    return mask.resize((size, size), Image.LANCZOS)


def main():
    if not REF.exists():
        raise SystemExit("missing asset: " + str(REF))
    src = Image.open(REF).convert("RGB")
    side = min(src.size)
    # Square crop: full face, white suit, tie and the whale emblem.
    square = src.crop((0, 0, side, side)).resize((512, 512), Image.LANCZOS).convert("RGBA")
    square.putalpha(rounded_mask(512, 76))
    square.save(ASSETS / "icon.png")
    square.resize((256, 256), Image.LANCZOS).save(ASSETS / "icon-256.png")
    sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)]
    square.save(ASSETS / "icon.ico", sizes=sizes)
    tray = square.resize((32, 32), Image.LANCZOS)
    tray.save(ASSETS / "tray.png")
    print("DeepestSeek portrait icons written to", ASSETS)


if __name__ == "__main__":
    main()
