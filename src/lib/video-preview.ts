import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { loadTailwindConfig } from './tailwind-config-loader.js';
import { renderVideo } from './video-renderer.js';
import { clearTemplateCache } from './renderer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface VideoPreviewOptions {
  templateName: string;
  templatePath: string;
  props: Record<string, any>;
  meta: any;
  port: number;
  open: boolean;
}

export async function startVideoPreview(options: VideoPreviewOptions) {
  const { templateName, templatePath, props, meta, port, open } = options;

  const app = express();

  // Try to load loopwind.json by searching up from template directory
  let loopwindConfig = null;
  const templateDir = path.dirname(templatePath);

  // Search up from template directory to find _loopwind/loopwind.json
  let searchDir = templateDir;
  while (searchDir !== path.dirname(searchDir)) { // Stop at root
    const loopwindJsonPath = path.join(searchDir, '_loopwind', 'loopwind.json');
    try {
      const loopwindContent = await fs.readFile(loopwindJsonPath, 'utf-8');
      loopwindConfig = JSON.parse(loopwindContent);
      break;
    } catch {
      // Not found here, try parent
      searchDir = path.dirname(searchDir);
    }
  }

  // Also try current working directory as fallback
  if (!loopwindConfig) {
    try {
      const cwdLoopwindPath = path.join(process.cwd(), '_loopwind', 'loopwind.json');
      const loopwindContent = await fs.readFile(cwdLoopwindPath, 'utf-8');
      loopwindConfig = JSON.parse(loopwindContent);
    } catch {
      // loopwind.json doesn't exist or couldn't be read - that's fine
    }
  }

  // Load Tailwind config for custom colors and theme values
  let tailwindTheme = null;
  try {
    const tailwindConfig = await loadTailwindConfig();
    if (tailwindConfig?.theme) {
      // Extract only the serializable theme parts
      tailwindTheme = {
        theme: {
          colors: tailwindConfig.theme.colors,
          spacing: tailwindConfig.theme.spacing,
          fontSize: tailwindConfig.theme.fontSize,
          borderRadius: tailwindConfig.theme.borderRadius,
          extend: tailwindConfig.theme.extend ? {
            colors: tailwindConfig.theme.extend.colors,
            spacing: tailwindConfig.theme.extend.spacing,
            fontSize: tailwindConfig.theme.extend.fontSize,
            borderRadius: tailwindConfig.theme.extend.borderRadius,
          } : undefined
        }
      };
    }
  } catch {
    // Tailwind config couldn't be loaded - that's fine
  }

  // Generate @font-face CSS for custom fonts from loopwind.json
  let fontFaceCSS = '';
  const fontFilePaths: { [key: string]: string } = {};
  let defaultFontFamily = "'Noto Sans', system-ui, sans-serif"; // Match Satori's default

  if (loopwindConfig?.fonts) {
    for (const [key, value] of Object.entries(loopwindConfig.fonts || {})) {
      if (!value || typeof value !== 'object') continue;

      const fontDef = value as { family: string[]; files?: Array<{ path: string; weight?: number; style?: string }> };

      if (fontDef.files && fontDef.files.length > 0 && fontDef.family && fontDef.family[0]) {
        const fontName = fontDef.family[0];

        // Use the sans font as the default body font
        if (key === 'sans') {
          defaultFontFamily = fontDef.family.map(f => f.includes(' ') ? `'${f}'` : f).join(', ');
        }

        for (const fileDef of fontDef.files) {
          // Resolve font path relative to CWD
          const fontPath = path.resolve(fileDef.path);
          const fontFileName = path.basename(fontPath);
          const fontExt = path.extname(fontPath).toLowerCase();

          // Map extension to format
          const formatMap: { [key: string]: string } = {
            '.woff2': 'woff2',
            '.woff': 'woff',
            '.ttf': 'truetype',
            '.otf': 'opentype',
          };
          const format = formatMap[fontExt] || 'truetype';

          // Store path for serving
          fontFilePaths[fontFileName] = fontPath;

          fontFaceCSS += `
    @font-face {
      font-family: '${fontName}';
      src: url('/fonts/${fontFileName}') format('${format}');
      font-weight: ${fileDef.weight || 400};
      font-style: ${fileDef.style || 'normal'};
    }`;
        }
      }
    }
  }

  // Create temporary directory for generated files
  const tempDir = path.join(__dirname, '../../.video-preview');
  await fs.mkdir(tempDir, { recursive: true });

  // Get the dist directory for imports
  // __dirname at runtime is dist/lib (when running from compiled package)
  // We use the compiled JS files which Vite can still HMR
  const distLibDir = path.join(__dirname);

  // Generate the entry file
  const entryContent = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { VideoPlayer } from '${distLibDir}/video-player.js';
import { tw } from '${distLibDir}/tailwind-browser.js';
import Template, { meta } from '${templatePath}';

const props = ${JSON.stringify(props)};

// Tailwind config theme (loaded server-side and serialized)
const tailwindConfig = ${JSON.stringify(tailwindTheme)};

// loopwind.json config (loaded server-side and embedded)
const loopwindConfig = ${JSON.stringify(loopwindConfig)};

function App() {
  return (
    <VideoPlayer
      Template={Template}
      meta={meta}
      props={props}
      tailwindConfig={tailwindConfig}
      loopwindConfig={loopwindConfig}
    />
  );
}

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<App />);

// Hot module replacement
if (import.meta.hot) {
  import.meta.hot.accept();
}
`;

  const entryPath = path.join(tempDir, 'entry.tsx');
  await fs.writeFile(entryPath, entryContent);

  // Generate index.html
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Video Preview: ${templateName}</title>
  <style>${fontFaceCSS}
    html {
      font-size: 16px; /* Match Satori's default rem base */
    }
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      overflow: hidden;
      font-family: ${defaultFontFamily};
    }
    /* Custom range slider styling */
    input[type="range"] {
      -webkit-appearance: none;
      appearance: none;
      outline: none;
    }
    input[type="range"]::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #7c3aed;
      cursor: pointer;
      margin-top: -4px;
    }
    input[type="range"]::-moz-range-thumb {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #7c3aed;
      cursor: pointer;
      border: none;
    }
    input[type="range"]::-webkit-slider-runnable-track {
      height: 6px;
      border-radius: 3px;
    }
    input[type="range"]::-moz-range-track {
      height: 6px;
      border-radius: 3px;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/entry.tsx"></script>
</body>
</html>
`;

  const htmlPath = path.join(tempDir, 'index.html');
  await fs.writeFile(htmlPath, htmlContent);

  // Dynamically import the React plugin
  // @ts-expect-error - moduleResolution incompatibility with @vitejs/plugin-react types
  const { default: react } = await import('@vitejs/plugin-react');

  // Create Vite server
  const vite = await createViteServer({
    root: tempDir,
    server: {
      middlewareMode: true,
      hmr: true,
    },
    plugins: [react()],
    define: {
      'process.env.NODE_ENV': JSON.stringify('development'),
      'process.env': JSON.stringify({}),
    },
    resolve: {
      alias: {
        // Ensure proper resolution of our library files
      }
    },
    optimizeDeps: {
      include: ['react', 'react-dom'],
      // Don't pre-bundle our local files
      exclude: ['video-player']
    },
    build: {
      rollupOptions: {
        input: entryPath
      }
    }
  });

  // Serve template directory for local assets (videos, images)
  app.use('/template', express.static(templateDir));

  // Serve font files from loopwind.json
  app.get('/fonts/:filename', async (req, res) => {
    const filename = req.params.filename;
    const fontPath = fontFilePaths[filename];

    if (!fontPath) {
      res.status(404).send('Font not found');
      return;
    }

    try {
      const fontData = await fs.readFile(fontPath);
      const ext = path.extname(filename).toLowerCase();
      const mimeTypes: { [key: string]: string } = {
        '.woff2': 'font/woff2',
        '.woff': 'font/woff',
        '.ttf': 'font/ttf',
        '.otf': 'font/otf',
      };
      res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
      res.send(fontData);
    } catch {
      res.status(404).send('Font not found');
    }
  });

  // API endpoint for SDK-based video rendering
  app.get('/api/render-video', async (req, res) => {
    try {
      console.log('Starting video render...');

      // Clear template cache to pick up latest changes
      clearTemplateCache();

      // Create temp output path
      const outputPath = path.join(tempDir, `render-${Date.now()}.mp4`);

      await renderVideo(templateName, props, outputPath);
      console.log('Video render complete');

      // Read the rendered video
      const videoBuffer = await fs.readFile(outputPath);

      // Clean up temp file
      await fs.unlink(outputPath).catch(() => {});

      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(videoBuffer);
    } catch (error: any) {
      console.error('Render error:', error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Use Vite's connect instance as middleware
  app.use(vite.middlewares);

  // Serve index.html for root
  app.get('/', async (req, res) => {
    try {
      let html = await fs.readFile(htmlPath, 'utf-8');
      html = await vite.transformIndexHtml(req.url, html);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    } catch (e: any) {
      vite.ssrFixStacktrace(e);
      res.status(500).end(e.message);
    }
  });

  // Start server
  const server = app.listen(port, () => {
    // Open browser if requested
    if (open) {
      import('open').then(({ default: openBrowser }) => {
        openBrowser(`http://localhost:${port}`);
      }).catch(() => {
        // Silently fail
      });
    }
  });

  // Cleanup function
  const cleanup = async () => {
    await vite.close();
    server.close();
    // Clean up temp files
    try {
      await fs.rm(tempDir, { recursive: true });
    } catch {
      // Ignore cleanup errors
    }
  };

  return { server, vite, cleanup };
}
