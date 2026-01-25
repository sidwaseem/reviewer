"""
CUID generator for creating IDs compatible with Prisma's @default(cuid()) format.
"""
import time
import random
import string
import hashlib


def generate_cuid() -> str:
    """
    Generate a CUID-like identifier compatible with Prisma.
    Format: c[timestamp][counter][fingerprint][random]
    Total length: ~25 characters
    """
    # Timestamp component (base36 encoded)
    timestamp = base36_encode(int(time.time() * 1000))

    # Counter component (resets on process restart)
    counter = base36_encode(get_counter())

    # Fingerprint (machine-specific, using random for simplicity)
    fingerprint = ''.join(random.choices(string.ascii_lowercase + string.digits, k=4))

    # Random component
    random_part = ''.join(random.choices(string.ascii_lowercase + string.digits, k=8))

    return f"c{timestamp}{counter}{fingerprint}{random_part}"


# Global counter for CUID generation
_counter = 0


def get_counter() -> int:
    """Get and increment the global counter."""
    global _counter
    _counter = (_counter + 1) % 1679616  # Reset after base36 max (36^4)
    return _counter


def base36_encode(number: int) -> str:
    """Encode a number in base36 (0-9, a-z)."""
    if number == 0:
        return '0'

    chars = string.digits + string.ascii_lowercase
    result = []

    while number:
        number, remainder = divmod(number, 36)
        result.append(chars[remainder])

    return ''.join(reversed(result))


def generate_slug(text: str) -> str:
    """
    Generate a URL-friendly slug from text.
    Adds a random suffix for uniqueness.
    """
    import re

    # Convert to lowercase and replace spaces with hyphens
    slug = text.lower().strip()
    slug = re.sub(r'[^\w\s-]', '', slug)
    slug = re.sub(r'[-\s]+', '-', slug)
    slug = slug.strip('-')

    # Add random suffix for uniqueness
    suffix = ''.join(random.choices(string.ascii_lowercase + string.digits, k=6))

    return f"{slug}-{suffix}"
