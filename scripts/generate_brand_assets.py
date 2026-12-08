"""Generate Morrow app icon/splash/favicon assets from official brand art."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
BRANDING = ASSETS / "branding"

SRC_SQUARE = BRANDING / "morrow-icon-original.jpg"
SRC_HERO = BRANDING / "morrow-hero-original.png"

CREAM = (252, 239, 230)  # sampled from official art
WARM_IVORY = (248, 245, 239)


def fill_black_corners(im: Image.Image, fill=CREAM, threshold: int = 12) -> Image.Image:
    """Replace near-black baked rounded-corner pixels with cream."""
    rgba = im.convert("RGBA")
    pixels = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, _a = pixels[x, y]
            if r < threshold and g < threshold and b < threshold:
                pixels[x, y] = (*fill, 255)
    return rgba


def content_bbox(rgb: Image.Image, threshold: int = 12) -> tuple[int, int, int, int]:
    mask = Image.new("L", rgb.size, 0)
    op = rgb.load()
    mp = mask.load()
    for y in range(rgb.size[1]):
        for x in range(rgb.size[0]):
            r, g, b = op[x, y]
            if not (r < threshold and g < threshold and b < threshold):
                mp[x, y] = 255
    bbox = mask.getbbox()
    if bbox is None:
        return (0, 0, rgb.size[0], rgb.size[1])
    return bbox


def make_square_icon(size: int = 1024) -> Image.Image:
    src = Image.open(SRC_SQUARE).convert("RGB")
    filled = fill_black_corners(src, CREAM).convert("RGB")
    bbox = content_bbox(src)
    cropped = filled.crop(bbox)

    out = Image.new("RGB", (size, size), CREAM)
    inset = int(size * 0.02)
    target = size - inset * 2
    cw, ch = cropped.size
    scale = max(target / cw, target / ch)
    nw, nh = int(cw * scale), int(ch * scale)
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - target) // 2
    top = (nh - target) // 2
    resized = resized.crop((left, top, left + target, top + target))
    out.paste(resized, (inset, inset))
    return out


def make_adaptive_foreground(size: int = 1024) -> Image.Image:
    """Full brand mark scaled into Android safe zone (~72%) on transparent canvas."""
    icon = make_square_icon(size).convert("RGBA")
    safe = int(size * 0.72)
    content = icon.resize((safe, safe), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(content, ((size - safe) // 2, (size - safe) // 2), content)
    return canvas


def make_adaptive_background(size: int = 1024) -> Image.Image:
    return Image.new("RGB", (size, size), CREAM)


def make_monochrome(size: int = 1024) -> Image.Image:
    """White silhouette of the brand mark for Android themed icons."""
    fg = make_adaptive_foreground(size)
    gray = fg.convert("L")
    alpha_src = fg.split()[-1]
    # Darker pixels (owl, cape, wordmark) become opaque white.
    mono = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    mp = mono.load()
    gp = gray.load()
    ap = alpha_src.load()
    for y in range(size):
        for x in range(size):
            if ap[x, y] < 16:
                continue
            # Skip near-cream background; keep mid/dark illustration.
            if gp[x, y] < 220:
                mp[x, y] = (255, 255, 255, 255)
    return mono.filter(ImageFilter.MedianFilter(3))


def make_favicon(size: int = 48) -> Image.Image:
    icon = make_square_icon(1024)
    w, h = icon.size
    crop_size = int(w * 0.62)
    left = (w - crop_size) // 2
    top = int(h * 0.08)
    head = icon.crop((left, top, left + crop_size, top + crop_size))
    return head.resize((size, size), Image.Resampling.LANCZOS)


def make_splash(size: int = 1024) -> Image.Image:
    icon = make_square_icon(size)
    pad = int(size * 0.08)
    inner = size - pad * 2
    resized = icon.resize((inner, inner), Image.Resampling.LANCZOS)
    out = Image.new("RGB", (size, size), CREAM)
    out.paste(resized, (pad, pad))
    return out


def save_hero() -> None:
    BRANDING.mkdir(parents=True, exist_ok=True)
    hero = Image.open(SRC_HERO).convert("RGBA")
    target_w = 1200
    scale = target_w / hero.size[0]
    hero = hero.resize(
        (target_w, int(hero.size[1] * scale)), Image.Resampling.LANCZOS
    )
    pad_x, pad_y = 40, 30
    canvas = Image.new(
        "RGB",
        (hero.size[0] + pad_x * 2, hero.size[1] + pad_y * 2),
        CREAM,
    )
    canvas.paste(hero.convert("RGB"), (pad_x, pad_y), hero)
    out = BRANDING / "morrow-hero.png"
    canvas.save(out, "PNG", optimize=True)
    print(f"saved {out} {canvas.size}")

    sq = make_square_icon(1024)
    src_out = BRANDING / "morrow-icon-source.png"
    sq.save(src_out, "PNG", optimize=True)
    print(f"saved {src_out}")


def main() -> None:
    BRANDING.mkdir(parents=True, exist_ok=True)
    print("Generating assets...")

    icon = make_square_icon(1024)
    icon.save(ASSETS / "icon.png", "PNG", optimize=True)
    print("icon.png", icon.size)

    splash = make_splash(1024)
    splash.save(ASSETS / "splash-icon.png", "PNG", optimize=True)
    print("splash-icon.png", splash.size)

    fav = make_favicon(48)
    fav.save(ASSETS / "favicon.png", "PNG", optimize=True)
    print("favicon.png", fav.size)

    fg = make_adaptive_foreground(1024)
    fg.save(ASSETS / "android-icon-foreground.png", "PNG", optimize=True)
    print("android-icon-foreground.png", fg.size)

    bg = make_adaptive_background(1024)
    bg.save(ASSETS / "android-icon-background.png", "PNG", optimize=True)
    print("android-icon-background.png", bg.size)

    mono = make_monochrome(1024)
    mono.save(ASSETS / "android-icon-monochrome.png", "PNG", optimize=True)
    print("android-icon-monochrome.png", mono.size)

    save_hero()

    for p in sorted(ASSETS.glob("*.png")):
        im = Image.open(p)
        print(f"VERIFY {p.name}: {im.size} mode={im.mode} bytes={p.stat().st_size}")
    for p in sorted(BRANDING.glob("*.png")):
        im = Image.open(p)
        print(f"VERIFY branding/{p.name}: {im.size} mode={im.mode} bytes={p.stat().st_size}")
    print("Done.")


if __name__ == "__main__":
    main()
