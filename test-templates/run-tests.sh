#!/bin/bash

# Test script for loopwind templates
# Outputs to test-templates/output/

# Run from project root to use correct node_modules
cd "$(dirname "$0")/.."

# Use local build
LW="node dist/cli.js"
OUT="test-templates/output"

echo "🧪 Running loopwind template tests..."
echo ""

mkdir -p $OUT

# Template base path
TPL="test-templates/loopwind/templates"

# Static image test
echo "📷 Testing static-image..."
$LW render $TPL/static-image/template.tsx '{"title":"Hello World","subtitle":"Testing static image template"}' --out $OUT/static-image.png

# QR code test
echo "📱 Testing qr-code..."
$LW render $TPL/qr-code/template.tsx '{"url":"https://loopwind.dev","title":"Scan to visit"}' --out $OUT/qr-code.png

# Composite template test
echo "🧩 Testing composite..."
$LW render $TPL/composite/template.tsx '{"title":"Composite Test","qrUrl":"https://github.com/tomtev/loopwind"}' --out $OUT/composite.png

# Animated intro video test
echo "🎬 Testing animated-intro..."
$LW render $TPL/animated-intro/template.tsx '{"title":"Welcome","subtitle":"Animation classes test"}' --out $OUT/animated-intro.mp4

# Video loops test
echo "🔄 Testing video-loops..."
$LW render $TPL/video-loops/template.tsx '{"title":"Loop Test"}' --out $OUT/video-loops.mp4

# Easing test video
echo "📈 Testing easing-test..."
$LW render $TPL/easing-test/template.tsx '{}' --out $OUT/easing-test.mp4

echo ""
echo "✅ All tests complete! Check $OUT/ for results."
echo ""
echo "Output files:"
ls -la $OUT/
