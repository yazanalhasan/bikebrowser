# -*- coding: utf-8 -*-
"""Purple on a sprite's outer ring, by CIELAB hue.

The measure the review of 537f25b used for key residue (MUST 4): "by
Lab-hue purple on the outer ring". Lab hue is closer to what an eye
calls purple than HSV hue is - it still finds the residue where the
key has been mixed down into a greyish or brownish outline, which the
HSV rule (saturation >= 0.28) let through on surface_copper and
mineral_deposit.

    ring    an opaque pixel with a transparent pixel (or the image
            border) among its eight neighbours
    purple  Lab hue angle 285-355 degrees with chroma >= 8

tests/act1-outline-not-purple.test.mjs carries the same arithmetic.
"""
import numpy as np

HUE = (285.0, 355.0)
CHROMA = 8.0


def lab(rgb):
    """sRGB (0-255, shape (...,3)) to CIELAB, D65."""
    c = rgb.astype(float) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    x = (c[..., 0] * 0.4124564 + c[..., 1] * 0.3575761 + c[..., 2] * 0.1804375) / 0.95047
    y = c[..., 0] * 0.2126729 + c[..., 1] * 0.7151522 + c[..., 2] * 0.0721750
    z = (c[..., 0] * 0.0193339 + c[..., 1] * 0.1191920 + c[..., 2] * 0.9503041) / 1.08883

    def f(t):
        return np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16.0 / 116.0)

    fx, fy, fz = f(x), f(y), f(z)
    return np.stack([116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)], axis=-1)


def purple(a):
    """Mask of opaque pixels that are purple by Lab hue."""
    out = lab(a[..., :3])
    hue = (np.degrees(np.arctan2(out[..., 2], out[..., 1])) + 360.0) % 360.0
    chroma = np.hypot(out[..., 1], out[..., 2])
    return (a[..., 3] > 20) & (hue >= HUE[0]) & (hue <= HUE[1]) & (chroma >= CHROMA)


def ring(a, reach=1):
    """Opaque pixels within `reach` of transparency or the image border."""
    solid = a[..., 3] > 20
    padded = np.pad(solid, reach, constant_values=False)
    near = np.zeros_like(padded)
    for dy in range(-reach, reach + 1):
        for dx in range(-reach, reach + 1):
            near |= ~np.roll(np.roll(padded, dy, axis=0), dx, axis=1)
    return near[reach:-reach, reach:-reach] & solid


def ring_purple(a):
    return int((purple(a) & ring(a)).sum())
