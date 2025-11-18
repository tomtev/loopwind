#!/bin/bash

# Test script for loopwind templates
# Outputs to test-templates/_loopwind/outputs/

cd "$(dirname "$0")"

echo "🧪 Running loopwind template tests..."
echo ""

# Static image test
echo "📷 Testing static-image..."
loopwind render static-image '{"title":"Hello World","subtitle":"Testing static image template"}' --out _loopwind/outputs/static-image.png

# QR code test
echo "📱 Testing qr-code..."
loopwind render qr-code '{"url":"https://loopwind.dev","title":"Scan to visit"}' --out _loopwind/outputs/qr-code.png

# Composite template test
echo "🧩 Testing composite..."
loopwind render composite '{"title":"Composite Test","qrUrl":"https://github.com/tomtev/loopwind"}' --out _loopwind/outputs/composite.png

# Animated intro video test
echo "🎬 Testing animated-intro..."
loopwind render animated-intro '{"title":"Welcome","subtitle":"Animation classes test"}' --out _loopwind/outputs/animated-intro.mp4

# Video loops test
echo "🔄 Testing video-loops..."
loopwind render video-loops '{"title":"Loop Test"}' --out _loopwind/outputs/video-loops.mp4

# Easing test video
echo "📈 Testing easing-test..."
loopwind render easing-test '{}' --out _loopwind/outputs/easing-test.mp4

echo ""
echo "✅ All tests complete! Check _loopwind/outputs/ for results."
echo ""
echo "Output files:"
ls -la _loopwind/outputs/
