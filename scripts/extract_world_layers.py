"""Extract owl sprites + patched plates from mockup art for layered animation."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
WORLD = ROOT / "assets" / "world"
SLICES = WORLD / "slices"


def feather_ellipse(size: tuple[int, int], inset: int = 4, blur: int = 10) -> Image.Image:
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((inset, inset, size[0] - inset, size[1] - inset), fill=255)
    return mask.filter(ImageFilter.GaussianBlur(blur))


def main() -> None:
    SLICES.mkdir(parents=True, exist_ok=True)
    home = Image.open(WORLD / "home-night.jpg").convert("RGB")
    lvl = Image.open(WORLD / "level-up.jpg").convert("RGB")
    hw, hh = home.size
    print("home", home.size)

    # Owl sits mid-scene on ledge — tighter crop from visual inspection
    owl_box = (
        int(hw * 0.32),
        int(hh * 0.48),
        int(hw * 0.68),
        int(hh * 0.68),
    )
    home.crop(owl_box).save(SLICES / "home_owl_tight.jpg", quality=95)

    # Stronger plate: cover owl with wood sampled from ledge under feet
    patched = home.copy()
    ox0, oy0, ox1, oy1 = owl_box
    ledge = home.crop((ox0 + 10, oy1 - 4, ox1 - 10, min(hh, oy1 + 30)))
    fill = ledge.resize((ox1 - ox0, oy1 - oy0), Image.Resampling.LANCZOS)
    fill = fill.filter(ImageFilter.GaussianBlur(6))
    mask = feather_ellipse(fill.size, inset=2, blur=22)
    patched.paste(fill, (ox0, oy0), mask)
    # Second pass slightly higher to erase head
    head_box = (ox0 + 8, oy0, ox1 - 8, oy0 + int((oy1 - oy0) * 0.72))
    hx0, hy0, hx1, hy1 = head_box
    sky = home.crop((hx0, max(0, hy0 - 40), hx1, hy0)).resize(
        (hx1 - hx0, hy1 - hy0), Image.Resampling.LANCZOS
    )
    sky = sky.filter(ImageFilter.GaussianBlur(8))
    patched.paste(sky, (hx0, hy0), feather_ellipse(sky.size, inset=4, blur=16))
    patched.save(WORLD / "home-night-plate.jpg", quality=95)

    # Owl sprite = crop from original (keep ledge contact shadow in frame)
    owl = home.crop(owl_box).convert("RGBA")
    owl.save(WORLD / "owl-home.png")

    # Level-up hero crop (owl + light pillar core)
    lw, lh = lvl.size
    lvl_box = (
        int(lw * 0.16),
        int(lh * 0.22),
        int(lw * 0.84),
        int(lh * 0.70),
    )
    lvl.crop(lvl_box).save(WORLD / "owl-levelup.png")
    lvl.save(WORLD / "level-up.jpg", quality=95)
    home.save(WORLD / "home-night.jpg", quality=95)

    # Write layout constants for the app to keep composition aligned
    layout = f"""/** Auto-tuned from mockup pixel boxes — do not hand-edit without re-running extract. */
export const WORLD_LAYOUT = {{
  homeImage: {{ width: {hw}, height: {hh} }},
  /** Normalized [0-1] owl hotspot / sprite frame on Home */
  owlFrame: {{
    left: {ox0 / hw:.4f},
    top: {oy0 / hh:.4f},
    width: {(ox1 - ox0) / hw:.4f},
    height: {(oy1 - oy0) / hh:.4f},
  }},
  exploreWorlds: {{ top: 0.22, right: 0.04 }},
  dailyGoalBottom: 0.14,
}} as const;
"""
    out = ROOT / "src" / "features" / "home" / "worldLayout.ts"
    out.write_text(layout, encoding="utf-8")
    print("owl_box", owl_box)
    print("wrote plate + sprites + worldLayout.ts")


if __name__ == "__main__":
    main()
