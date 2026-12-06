#!/usr/bin/env python3
"""Prepares a story photo for the card.

Usage: python3 cutout.py photo.jpg out.png

Keeps the main subject and everything below it (its ground) and removes the
background above it, so the card's yellow stroke runs along the subject's top edge.
If the cut-out tool is missing or finds no clear subject, keeps the lower part
of the photo with a straight top edge instead. Prints which of the two it did.
"""
import sys
from PIL import Image, ImageChops, ImageFilter, ImageOps

MAX_WIDTH = 1600


def load(path):
    image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    if image.width > MAX_WIDTH:
        image = image.resize((MAX_WIDTH, round(image.height * MAX_WIDTH / image.width)), Image.LANCZOS)
    return image


def subject_mask(image):
    try:
        from rembg import new_session, remove
    except ImportError:
        return None
    session = new_session("isnet-general-use")
    mask = remove(image, session=session, only_mask=True)
    return mask.convert("L").point(lambda v: 255 if v > 110 else 0)


def main(source, target):
    photo = load(source)
    mask = subject_mask(photo)
    box = mask.getbbox() if mask else None
    area = (mask.histogram()[255] / (photo.width * photo.height)) if box else 0
    # a clear subject covers a fair part of the photo but not all of it, and does not start at the very top
    if box and 0.04 < area < 0.75 and box[1] > photo.height * 0.04:
        left, top, right, bottom = box
        horizon = top + int((bottom - top) * 0.62)
        ground = Image.new("L", photo.size, 0)
        ground.paste(255, (0, horizon, photo.width, photo.height))
        keep = ImageChops.lighter(mask, ground).filter(ImageFilter.GaussianBlur(1.2))
        result = photo.convert("RGBA")
        result.putalpha(keep)
        result.crop((0, max(0, top - 4), photo.width, photo.height)).save(target)
        print("cut out")
    else:
        # no clear subject: the lower 70% of the photo, straight top edge
        start = int(photo.height * 0.3)
        photo.crop((0, start, photo.width, photo.height)).save(target)
        print("whole photo")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
