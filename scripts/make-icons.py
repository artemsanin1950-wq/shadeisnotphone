"""Generate the ShadePhone app icon (obsidian + gold) without external assets."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

S = 1024


def vertical_gradient(size, top, bottom):
    t = np.linspace(0.0, 1.0, size)[:, None, None]
    top = np.array(top, dtype=np.float32)[None, None, :]
    bottom = np.array(bottom, dtype=np.float32)[None, None, :]
    arr = (top * (1 - t) + bottom * t).astype(np.uint8)
    arr = np.repeat(arr, size, axis=1)
    return Image.fromarray(arr, "RGB")


def find_font(names, size):
    for n in names:
        p = Path("C:/Windows/Fonts") / n
        if p.exists():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


GOLD = (212, 175, 90, 255)
GOLD_LIGHT = (240, 212, 138, 255)


def make_app_icon():
    bg = vertical_gradient(S, (25, 28, 39), (7, 8, 12)).convert("RGBA")

    # soft gold halo top-left
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-260, -340, 720, 420), fill=(212, 175, 90, 46))
    glow = glow.filter(ImageFilter.GaussianBlur(150))
    bg = Image.alpha_composite(bg, glow)

    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=224, fill=255)
    icon = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    icon.paste(bg, (0, 0), mask)
    d = ImageDraw.Draw(icon)

    # outer gold border
    d.rounded_rectangle([24, 24, S - 25, S - 25], radius=202, outline=GOLD, width=16)

    # phone body
    px1, py1, px2, py2 = 326, 162, 698, 862
    d.rounded_rectangle([px1, py1, px2, py2], radius=76, fill=(12, 14, 21, 255), outline=GOLD, width=28)

    # screen
    d.rounded_rectangle([px1 + 44, py1 + 48, px2 - 44, py2 - 44], radius=36, fill=(17, 21, 32, 255))
    # inner subtle glow at the top of the screen
    screen_glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sgd = ImageDraw.Draw(screen_glow)
    sgd.ellipse((px1 + 70, py1 + 20, px2 - 70, py1 + 320), fill=(212, 175, 90, 55))
    screen_glow = screen_glow.filter(ImageFilter.GaussianBlur(50))
    screen_mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(screen_mask).rounded_rectangle([px1 + 44, py1 + 48, px2 - 44, py2 - 44], radius=36, fill=255)
    glow_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    glow_layer.paste(screen_glow, (0, 0), screen_mask)
    icon = Image.alpha_composite(icon, glow_layer)
    d = ImageDraw.Draw(icon)

    # notch
    d.rounded_rectangle([456, 186, 568, 212], radius=13, fill=(212, 175, 90, 235))

    # golden S monogram
    font = find_font(["georgiab.ttf", "georgia.ttf", "timesbd.ttf"], 380)
    d.text((S // 2, 524), "S", font=font, fill=GOLD_LIGHT, anchor="mm")

    # tiny dot under the monogram
    d.ellipse((500, 746, 524, 770), fill=GOLD)

    icon = icon.resize((512, 512), Image.LANCZOS)
    icon.save(ASSETS / "icon.png")
    icon.resize((256, 256), Image.LANCZOS).save(ASSETS / "icon-256.png")
    sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)]
    icon.save(ASSETS / "icon.ico", sizes=sizes)


def make_tray_icon():
    T = 256
    img = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([10, 10, T - 11, T - 11], radius=56, fill=(11, 13, 20, 245), outline=GOLD, width=9)
    d.rounded_rectangle([82, 32, 174, 224], radius=24, fill=(11, 13, 20, 255), outline=GOLD, width=14)
    d.rounded_rectangle([112, 48, 144, 58], radius=5, fill=GOLD)
    font = find_font(["georgiab.ttf", "georgia.ttf", "timesbd.ttf"], 92)
    d.text((T // 2, 132), "S", font=font, fill=GOLD_LIGHT, anchor="mm")
    d.ellipse((120, 194, 136, 210), fill=GOLD)
    img.resize((32, 32), Image.LANCZOS).save(ASSETS / "tray.png")


if __name__ == "__main__":
    make_app_icon()
    make_tray_icon()
    print("icons written to", ASSETS)
