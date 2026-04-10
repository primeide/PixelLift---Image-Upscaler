# PixelLift

PixelLift is a modern browser-based image quality enhancer with 4K and 8K export presets.

## Features

- Drag-and-drop image upload
- 4K and 8K preset targeting
- Custom scale multiplier
- Brightness, contrast, saturation, sharpening, and noise reduction controls
- Before and after comparison slider
- PNG, JPG, and WebP export
- Lightweight local server with no dependencies

## Run locally

```bash
npm start
```

Then open `http://localhost:3000`.

## Notes

- The enhancement pipeline is fully client-side and uses progressive canvas upscaling plus post-processing controls.
- This improves visual quality for many images, but it is not a cloud AI super-resolution model.
