# Test Templates

This folder contains test templates and scripts to verify loopwind functionality.

## CLI Tests

Test all template types using the CLI:

```bash
# Create output directory
mkdir -p output

# Static image
node ../dist/cli.js render static-image --format png --out output/static-image.png '{"title":"Hello","subtitle":"World"}'

# QR code
node ../dist/cli.js render qr-code --format png --out output/qr-code.png '{"url":"https://example.com","title":"Test QR"}'

# Animated intro (transitions)
node ../dist/cli.js render animated-intro --format mp4 --out output/animated-intro.mp4 '{"title":"Welcome","subtitle":"Test Subtitle"}'

# Video loops
node ../dist/cli.js render video-loops --format mp4 --out output/video-loops.mp4 '{"title":"Loops"}'

# Composite (embedded templates)
node ../dist/cli.js render composite --format png --out output/composite.png '{"title":"Test Composite","qrUrl":"https://example.com"}'

# Easing test
node ../dist/cli.js render easing-test --format mp4 --out output/easing-test.mp4 '{}'
```

## SDK Tests

Test programmatic rendering with the SDK:

```bash
node test-sdk.mjs
```

This tests:
1. Static image rendering (PNG, JPEG, WebP formats)
2. Animated video rendering with transitions
3. QR code generation
4. Different output formats

## Templates

| Template | Type | Description |
|----------|------|-------------|
| `static-image` | image | Basic OG image with gradient background |
| `qr-code` | image | QR code generation with `qr()` helper |
| `animated-intro` | video | Transition animations (bounce-in, fade-in-up) |
| `video-loops` | video | Loop animations (pulse, bounce, spin, float, wiggle, ping) |
| `composite` | image | Template composition with `template()` helper |
| `easing-test` | video | Visual comparison of easing functions |

## Features Tested

- **Helpers**: `tw()`, `qr()`, `template()`
- **Animations**: Transition animations with progress, loop animations with frame
- **Easing**: linear, ease-in, ease-out, ease-in-out, cubic, quart variants
- **Formats**: PNG, JPEG, WebP, MP4
- **SDK**: `defineTemplate()`, `renderImage()`, `renderVideo()`
