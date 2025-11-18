#!/bin/bash

# Test script for loopwind templates
# Outputs to test-templates/output/

cd "$(dirname "$0")"

# Use local build
LW="node ../dist/cli.js"

echo "🧪 Running loopwind template tests..."
echo ""

mkdir -p output

# Static image test
echo "📷 Testing static-image..."
$LW render static-image '{"title":"Hello World","subtitle":"Testing static image template"}' --out output/static-image.png

# QR code test
echo "📱 Testing qr-code..."
$LW render qr-code '{"url":"https://loopwind.dev","title":"Scan to visit"}' --out output/qr-code.png

# Composite template test
echo "🧩 Testing composite..."
$LW render composite '{"title":"Composite Test","qrUrl":"https://github.com/tomtev/loopwind"}' --out output/composite.png

# Animated intro video test
echo "🎬 Testing animated-intro..."
$LW render animated-intro '{"title":"Welcome","subtitle":"Animation classes test"}' --out output/animated-intro.mp4

# Video loops test
echo "🔄 Testing video-loops..."
$LW render video-loops '{"title":"Loop Test"}' --out output/video-loops.mp4

# Easing test video
echo "📈 Testing easing-test..."
$LW render easing-test '{}' --out output/easing-test.mp4

echo ""
echo "✅ All tests complete! Check output/ for results."
echo ""
echo "Output files:"
ls -la output/
