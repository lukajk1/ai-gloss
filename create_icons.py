#!/usr/bin/env python3
"""
Chrome Extension Icon Generator
Resizes an input image to create 16x16, 48x48, and 128x128 PNG icons.
"""

import sys
from pathlib import Path
from PIL import Image

def create_icons(input_path, output_dir=None):
    """
    Create Chrome extension icons from an input image.

    Args:
        input_path: Path to the source image
        output_dir: Directory to save icons (defaults to same as input)
    """
    # Validate input
    input_file = Path(input_path)
    if not input_file.exists():
        print(f"Error: Input file '{input_path}' not found")
        sys.exit(1)

    # Set output directory
    if output_dir is None:
        output_dir = input_file.parent
    else:
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)

    # Define icon sizes
    sizes = [16, 48, 128]

    try:
        # Open source image
        print(f"Loading image: {input_file}")
        img = Image.open(input_file)

        # Convert to RGBA if necessary (to preserve transparency)
        if img.mode != 'RGBA':
            img = img.convert('RGBA')

        # Create each icon size
        for size in sizes:
            # Resize with high-quality resampling
            resized = img.resize((size, size), Image.Resampling.LANCZOS)

            # Save icon
            output_path = output_dir / f"icon{size}.png"
            resized.save(output_path, 'PNG')
            print(f"Created: {output_path}")

        print("\nSuccess! All icons created.")

    except Exception as e:
        print(f"Error processing image: {e}")
        sys.exit(1)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python create_icons.py <input_image> [output_directory]")
        print("\nExample:")
        print("  python create_icons.py my_logo.png")
        print("  python create_icons.py my_logo.png ./icons")
        sys.exit(1)

    input_path = sys.argv[1]
    output_dir = sys.argv[2] if len(sys.argv) > 2 else None

    create_icons(input_path, output_dir)
