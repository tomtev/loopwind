import { useState, useEffect } from 'react';
import CodeEditor from './CodeEditor';

interface TemplateInfo {
  id: string;
  name: string;
  description: string;
  template: string;
  props: Record<string, any>;
}

interface PlaygroundEditorProps {
  defaultTemplate: string;
  defaultProps: string;
  defaultConfig: string;
  currentExample?: string;
  onRefresh: (templateCode: string, props: string, config: string) => void;
}

export default function PlaygroundEditor({
  defaultTemplate,
  defaultProps,
  defaultConfig,
  currentExample = 'default',
  onRefresh
}: PlaygroundEditorProps) {
  const [currentTab, setCurrentTab] = useState<'template' | 'props' | 'config'>('template');
  const [templateCode, setTemplateCode] = useState(defaultTemplate);
  const [propsCode, setPropsCode] = useState(defaultProps);
  const [configCode, setConfigCode] = useState(defaultConfig);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [templates, setTemplates] = useState<TemplateInfo[]>([]);
  const [loading, setLoading] = useState(true);

  // Load templates from API
  useEffect(() => {
    async function loadTemplates() {
      try {
        const response = await fetch('/api/playground/templates');
        const data = await response.json();
        setTemplates(data.templates || []);
      } catch (error) {
        console.error('Failed to load templates:', error);
      } finally {
        setLoading(false);
      }
    }
    loadTemplates();
  }, []);

  const handleRefresh = async () => {
    const imageContainer = document.getElementById('image-preview-container');
    const videoContainer = document.getElementById('video-preview-container');

    if (!templateCode.trim()) {
      if (imageContainer) {
        imageContainer.innerHTML = '<div class="preview-loading">Click "Render" to render preview...</div>';
        imageContainer.style.display = 'flex';
      }
      if (videoContainer) {
        videoContainer.style.display = 'none';
      }
      return;
    }

    let props;
    try {
      props = propsCode.trim() ? JSON.parse(propsCode) : {};
    } catch (e: any) {
      if (imageContainer) {
        imageContainer.innerHTML = `<div class="preview-error">Invalid JSON in Props:\n${e.message}</div>`;
        imageContainer.style.display = 'flex';
      }
      if (videoContainer) {
        videoContainer.style.display = 'none';
      }
      return;
    }

    let config;
    try {
      config = configCode.trim() ? JSON.parse(configCode) : undefined;
    } catch (e: any) {
      if (imageContainer) {
        imageContainer.innerHTML = `<div class="preview-error">Invalid JSON in loopwind.json:\n${e.message}</div>`;
        imageContainer.style.display = 'flex';
      }
      if (videoContainer) {
        videoContainer.style.display = 'none';
      }
      return;
    }

    // Call the global renderPreview function
    if ((window as any).renderPreview) {
      await (window as any).renderPreview(templateCode, props, config);
    }
  };

  // Expose refresh function to window for keyboard shortcut
  (window as any).playgroundRefresh = handleRefresh;

  // Expose editor state to window for export button
  (window as any).playgroundEditorState = {
    templateCode,
    propsCode,
    configCode
  };

  return (
    <>
      {/* Examples Sidebar */}
      <div style={{
        width: sidebarOpen ? '240px' : '0',
        minWidth: sidebarOpen ? '240px' : '0',
        maxWidth: sidebarOpen ? '240px' : '0',
        display: 'flex',
        flexDirection: 'column',
        borderRight: sidebarOpen ? '1px solid #27272a' : 'none',
        background: '#09090b',
        overflow: 'hidden',
        transition: 'all 0.3s ease'
      }}>
        <div style={{
          padding: '1rem',
          borderBottom: '1px solid #27272a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#fafafa' }}>Examples</h3>
          <button
            onClick={() => setSidebarOpen(false)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#a1a1aa',
              cursor: 'pointer',
              padding: '0.25rem',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0.5rem'
        }}>
          {loading ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: '#a1a1aa', fontSize: '0.875rem' }}>
              Loading templates...
            </div>
          ) : templates.length === 0 ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: '#a1a1aa', fontSize: '0.875rem' }}>
              No templates found
            </div>
          ) : (
            templates.map((template) => (
              <a
                key={template.id}
                href={`/playground/${template.id}`}
                style={{
                  display: 'block',
                  padding: '0.75rem',
                  borderRadius: '0.375rem',
                  background: currentExample === template.id ? '#18181b' : 'transparent',
                  color: currentExample === template.id ? '#fafafa' : '#a1a1aa',
                  textDecoration: 'none',
                  marginBottom: '0.25rem',
                  transition: 'all 0.2s',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  if (currentExample !== template.id) {
                    e.currentTarget.style.background = '#18181b';
                    e.currentTarget.style.color = '#e4e4e7';
                  }
                }}
                onMouseLeave={(e) => {
                  if (currentExample !== template.id) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = '#a1a1aa';
                  }
                }}
              >
                <div style={{ fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.25rem' }}>
                  {template.name}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#71717a', lineHeight: '1.4' }}>
                  {template.description}
                </div>
              </a>
            ))
          )}
        </div>
      </div>

      {/* Editor Panel */}
      <div className="editor-panel" style={{
        width: '600px',
        minWidth: '600px',
        maxWidth: '600px',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid #27272a',
        background: '#09090b',
        overflow: 'hidden'
      }}>
      <div className="editor-tabs" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem',
        padding: '0.75rem 1rem',
        borderBottom: '1px solid #27272a',
        background: '#0a0a0a'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              padding: '0.5rem',
              borderRadius: '0.375rem',
              background: sidebarOpen ? '#18181b' : 'transparent',
              color: sidebarOpen ? '#fafafa' : '#a1a1aa',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              marginRight: '0.5rem'
            }}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
            </svg>
          </button>
          <button
            className={`editor-tab ${currentTab === 'template' ? 'active' : ''}`}
            onClick={() => setCurrentTab('template')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.375rem',
              background: currentTab === 'template' ? '#18181b' : 'transparent',
              color: currentTab === 'template' ? '#fafafa' : '#a1a1aa',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500',
              transition: 'all 0.2s'
            }}
          >
            template.tsx
          </button>
          <button
            className={`editor-tab ${currentTab === 'props' ? 'active' : ''}`}
            onClick={() => setCurrentTab('props')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.375rem',
              background: currentTab === 'props' ? '#18181b' : 'transparent',
              color: currentTab === 'props' ? '#fafafa' : '#a1a1aa',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500',
              transition: 'all 0.2s'
            }}
          >
            props.json
          </button>
          <button
            className={`editor-tab ${currentTab === 'config' ? 'active' : ''}`}
            onClick={() => setCurrentTab('config')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.375rem',
              background: currentTab === 'config' ? '#18181b' : 'transparent',
              color: currentTab === 'config' ? '#fafafa' : '#a1a1aa',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500',
              transition: 'all 0.2s'
            }}
          >
            loopwind.json
          </button>
        </div>
        <button
          onClick={handleRefresh}
          className="btn btn-secondary"
          style={{
            padding: '0.375rem 0.75rem',
            fontSize: '0.813rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: '#18181b',
            color: '#fafafa',
            border: '1px solid #27272a',
            borderRadius: '0.375rem',
            cursor: 'pointer'
          }}
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
          Render
          <kbd
            id="refresh-kbd"
            style={{
              padding: '0.125rem 0.375rem',
              background: '#18181b',
              border: '1px solid #27272a',
              borderRadius: '0.25rem',
              fontSize: '0.688rem',
              fontFamily: 'monospace'
            }}
          >
            {typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0 ? '⌘↵' : 'Ctrl+↵'}
          </kbd>
        </button>
      </div>
      <div className="editor-content" style={{ flex: 1, display: 'flex', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: currentTab === 'template' ? 'flex' : 'none', flex: 1, width: '100%', height: '100%' }}>
          <CodeEditor
            value={templateCode}
            onChange={setTemplateCode}
            language="javascript"
            placeholder="Write your template here..."
          />
        </div>
        <div style={{ display: currentTab === 'props' ? 'flex' : 'none', flex: 1, width: '100%', height: '100%' }}>
          <CodeEditor
            value={propsCode}
            onChange={setPropsCode}
            language="json"
            placeholder='{"title": "Hello", "subtitle": "World"}'
          />
        </div>
        <div style={{ display: currentTab === 'config' ? 'flex' : 'none', flex: 1, width: '100%', height: '100%' }}>
          <CodeEditor
            value={configCode}
            onChange={setConfigCode}
            language="json"
            placeholder='{"colors": {"primary": "#3b82f6"}}'
          />
        </div>
      </div>
    </div>
    </>
  );
}
