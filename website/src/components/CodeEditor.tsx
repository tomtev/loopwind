import { useEffect, useRef, useState } from 'react';
import { basicSetup } from 'codemirror';
import { EditorView, keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { githubDark } from '@uiw/codemirror-theme-github';
import { defaultKeymap, indentWithTab } from '@codemirror/commands';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: 'javascript' | 'json';
  placeholder?: string;
}

export default function CodeEditor({ value, onChange, language, placeholder }: CodeEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const [isFormatting, setIsFormatting] = useState(false);

  useEffect(() => {
    if (!editorRef.current) return;

    const languageExtension = language === 'json' ? json() : javascript({ jsx: true, typescript: true });

    const state = EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        languageExtension,
        githubDark,
        keymap.of([...defaultKeymap, indentWithTab]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChange(update.state.doc.toString());
          }
        }),
        EditorView.theme({
          '&': {
            height: '100%',
            fontSize: '14px',
          },
          '.cm-scroller': {
            overflow: 'auto',
            fontFamily: "'SF Mono', Monaco, 'Cascadia Code', 'Roboto Mono', Consolas, 'Courier New', monospace",
          },
          '.cm-content': {
            padding: '1rem',
            minHeight: '100%',
          },
          '.cm-gutters': {
            borderRight: 'none',
          },
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
    };
  }, [language]);

  // Update editor content when value prop changes externally
  useEffect(() => {
    if (viewRef.current) {
      const currentValue = viewRef.current.state.doc.toString();
      if (currentValue !== value) {
        viewRef.current.dispatch({
          changes: { from: 0, to: currentValue.length, insert: value },
        });
      }
    }
  }, [value]);

  const handleFormat = async () => {
    if (!viewRef.current || isFormatting) return;

    const currentValue = viewRef.current.state.doc.toString();
    setIsFormatting(true);

    try {
      let formatted: string;
      if (language === 'json') {
        // Simple JSON formatting
        const parsed = JSON.parse(currentValue);
        formatted = JSON.stringify(parsed, null, 2);
      } else {
        // Use Prettier via CDN for TypeScript/JSX
        const prettierModule = await import('https://unpkg.com/prettier@3.2.5/standalone.mjs');
        const parserTypeScript = await import('https://unpkg.com/prettier@3.2.5/plugins/typescript.mjs');
        const parserEstree = await import('https://unpkg.com/prettier@3.2.5/plugins/estree.mjs');

        formatted = await prettierModule.format(currentValue, {
          parser: 'typescript',
          plugins: [parserTypeScript, parserEstree],
          tabWidth: 2,
          semi: true,
          singleQuote: true,
          jsxSingleQuote: false,
          trailingComma: 'es5',
        });
      }

      viewRef.current.dispatch({
        changes: { from: 0, to: currentValue.length, insert: formatted },
      });
      onChange(formatted);
    } catch (error) {
      console.error('Format error:', error);
    } finally {
      setIsFormatting(false);
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        position: 'absolute',
        top: '0.5rem',
        right: '0.5rem',
        zIndex: 10
      }}>
        <button
          onClick={handleFormat}
          disabled={isFormatting}
          style={{
            padding: '0.375rem 0.75rem',
            borderRadius: '0.375rem',
            fontSize: '0.75rem',
            fontWeight: '500',
            cursor: isFormatting ? 'not-allowed' : 'pointer',
            background: '#18181b',
            color: '#fafafa',
            border: '1px solid #27272a',
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
            transition: 'all 0.2s',
            opacity: isFormatting ? 0.6 : 1,
          }}
          onMouseEnter={(e) => !isFormatting && (e.currentTarget.style.background = '#27272a')}
          onMouseLeave={(e) => !isFormatting && (e.currentTarget.style.background = '#18181b')}
        >
          <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path>
          </svg>
          {isFormatting ? 'Formatting...' : 'Format'}
        </button>
      </div>
      <div ref={editorRef} style={{ flex: 1, overflow: 'hidden' }} />
    </div>
  );
}
