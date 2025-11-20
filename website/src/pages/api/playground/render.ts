import type { APIRoute } from 'astro';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    // Clone request to avoid body consumption issues
    const clonedRequest = request.clone();

    // Read body as text first, then parse
    const body = await clonedRequest.text();

    let templateCode, props, config, format = 'svg', isExport = false;

    try {
      const parsed = JSON.parse(body);
      templateCode = parsed.templateCode;
      props = parsed.props;
      config = parsed.config;
      format = parsed.format || 'svg';
      isExport = parsed.export || false;
    } catch (e: any) {
      return new Response(JSON.stringify({
        message: 'Invalid JSON in request body',
        details: e.message
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!templateCode) {
      return new Response(JSON.stringify({ message: 'Template code is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Dynamic imports
    const { compileTemplate } = await import('loopwind/sdk/compiler');
    const { defineTemplateFromSource, renderImage, renderVideo, previewVideo } = await import('loopwind/sdk');

    // Strip TypeScript syntax before compilation
    let cleanedTemplateCode = templateCode
      // Remove 'as const'
      .replace(/\s+as\s+const/g, '')
      // Remove type annotations from function parameters
      .replace(/\(\s*{\s*([^}]+)\s*}\s*:\s*{[^}]+}\s*\)/g, '({ $1 })')
      // Remove type annotations from variables
      .replace(/:\s*["']string["']/g, ': "string"')
      .replace(/:\s*["']number["']/g, ': "number"')
      .replace(/:\s*["']array["']/g, ': "array"')
      .replace(/:\s*["']object["']/g, ': "object"');

    // Compile JSX template to JavaScript
    let compiledCode: string;
    try {
      compiledCode = compileTemplate(cleanedTemplateCode);
    } catch (error: any) {
      return new Response(JSON.stringify({
        message: `Compilation failed: ${error.message}`,
        details: error.stack
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Create template from compiled source
    let template;
    try {
      template = defineTemplateFromSource(compiledCode, config ? { config } : undefined);
    } catch (error: any) {
      return new Response(JSON.stringify({
        message: `Template definition failed: ${error.message}`,
        details: error.stack
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if it's a video or image template
    const isVideo = template.type === 'video';

    // Render the template
    try {
      if (isVideo) {
        // Video template
        if (isExport) {
          // Export as MP4
          const buffer = await renderVideo(template, props);
          return new Response(buffer, {
            status: 200,
            headers: {
              'Content-Type': 'video/mp4',
              'Content-Disposition': 'attachment; filename="loopwind-playground.mp4"'
            }
          });
        } else {
          // Preview as interactive video player with frames
          const frames = await previewVideo(template, props, {
            format: 'svg'
          });

          return new Response(JSON.stringify({
            type: 'video',
            frames
          }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      } else {
        // Image template
        const renderFormat = isExport ? 'png' : format;
        const buffer = await renderImage(template, props, {
          format: renderFormat as 'png' | 'svg' | 'jpeg' | 'webp',
        });

        if (isExport) {
          // Return binary data for download
          return new Response(buffer, {
            status: 200,
            headers: {
              'Content-Type': 'image/png',
              'Content-Disposition': 'attachment; filename="loopwind-playground.png"'
            }
          });
        } else {
          // Return data URL for preview
          if (format === 'svg') {
            const svgString = buffer.toString('utf-8');
            const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svgString).toString('base64')}`;

            return new Response(JSON.stringify({
              type: 'image',
              data: dataUrl
            }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' }
            });
          } else {
            const base64 = buffer.toString('base64');
            const mimeType = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
            const dataUrl = `data:${mimeType};base64,${base64}`;

            return new Response(JSON.stringify({
              type: 'image',
              data: dataUrl
            }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }
      }
    } catch (error: any) {
      return new Response(JSON.stringify({
        message: `Render failed: ${error.message}`,
        details: error.stack
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  } catch (error: any) {
    return new Response(JSON.stringify({
      message: `Unexpected error: ${error.message}`,
      details: error.stack
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
