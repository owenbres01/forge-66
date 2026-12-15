#!/usr/bin/env python3
"""Original Forge 66 icon: a gold ring and the number 66. No character art."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1] / "public" / "icons"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def icon(size: int, maskable: bool) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    bg = (9, 10, 16, 255)
    if maskable:
        draw.rectangle((0, 0, size, size), fill=bg)
        pad = int(size * 0.18)
    else:
        radius = int(size * 0.22)
        draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=bg)
        pad = int(size * 0.14)
    cx = cy = size // 2
    rad = size // 2 - pad
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=(143, 211, 255, 120))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=max(1, size * 0.04)))
    img = Image.alpha_composite(img, glow)
    draw = ImageDraw.Draw(img)
    ring = max(4, size // 16)
    draw.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), outline=(255, 200, 87, 255), width=ring)
    inner = int(rad * 0.68)
    draw.ellipse((cx - inner, cy - inner, cx + inner, cy + inner), fill=(18, 20, 30, 255))
    font = ImageFont.truetype(FONT, int(size * 0.26))
    text = "66"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((cx - tw / 2, cy - th / 2 - bbox[1] * 0.12), text, font=font, fill=(255, 226, 150, 255))
    return img


def main() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    icon(192, False).save(ROOT / "icon-192.png")
    icon(512, False).save(ROOT / "icon-512.png")
    icon(512, True).save(ROOT / "icon-maskable-512.png")
    icon(180, False).save(ROOT / "apple-touch-icon.png")
    print(ROOT)


if __name__ == "__main__":
    main()
