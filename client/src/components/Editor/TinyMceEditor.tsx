import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    tinymce: any;
    editorparameters: any;
    serviceUrl: string;
    resourcesUrl: string;
  }
}

interface TinyMceEditorProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  height?: number;
  placeholder?: string;
  disabled?: boolean;
  compact?: boolean;
  toolbar?: string;
}

export const TinyMceEditor: React.FC<TinyMceEditorProps> = ({
  id,
  value,
  onChange,
  height,
  disabled = false,
  compact = false,
  toolbar,
}) => {
  const generatedIdRef = useRef<string>(`tinymce-editor-${Math.random().toString(36).substring(2, 9)}`);
  const editorId = id || generatedIdRef.current;
  const editorInstanceRef = useRef<any>(null);
  const isUpdatingRef = useRef<boolean>(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;

  const actualHeight = height || (compact ? 110 : 260);

  useEffect(() => {
    let checkInterval: any = null;

    const initEditor = () => {
      if (!window.tinymce) return false;

      const element = document.getElementById(editorId);
      if (!element) return false;

      // Clean up previous instance with this ID if any
      const existing = window.tinymce.get(editorId);
      if (existing) {
        window.tinymce.remove(existing);
      }

      const defaultCompactToolbar =
        'undo redo | tiny_mce_wiris_formulaEditor tiny_mce_wiris_formulaEditorChemistry | bold italic underline superscript subscript | forecolor | removeformat';
      const defaultFullToolbar =
        'undo redo | tiny_mce_wiris_formulaEditor tiny_mce_wiris_formulaEditorChemistry | bold italic underline superscript subscript | forecolor | bullist numlist | table image | alignleft aligncenter alignright | code preview';

      window.tinymce.init({
        selector: `#${editorId}`,
        height: actualHeight,
        min_height: compact ? 85 : 200,
        menubar: false,
        statusbar: !compact,
        plugins: compact
          ? 'tiny_mce_wiris paste textcolor image charmap'
          : 'tiny_mce_wiris code table preview image charmap autoresize paste help wordcount lists textcolor colorpicker',
        toolbar: toolbar || (compact ? defaultCompactToolbar : defaultFullToolbar),
        forced_root_block: '',
        extended_valid_elements: 'img[*],math[*],mrow[*],msqrt[*],mfrac[*],mn[*],mo[*],mi[*],msup[*],msub[*],msubsup[*]',
        custom_elements: 'math,mrow,msqrt,mfrac,mn,mo,mi,msup,msub,msubsup',
        content_style: `
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: ${compact ? '13px' : '14px'};
            color: #1e293b;
            padding: ${compact ? '6px 10px' : '10px'};
            margin: 0;
            line-height: 1.45;
          }
          img.Wirisformula {
            vertical-align: middle;
            display: inline-block;
            cursor: pointer;
          }
        `,
        language: 'vi',
        readonly: disabled ? 1 : 0,
        setup: (editor: any) => {
          editorInstanceRef.current = editor;

          const updateWirisFormulaImages = () => {
            if (!editor || !editor.getBody) return;
            try {
              const body = editor.getBody();
              if (!body) return;
              const imgs = body.querySelectorAll('img.Wirisformula, img[data-mathml]');
              imgs.forEach((img: HTMLImageElement) => {
                const rawMml = img.getAttribute('data-mathml');
                if (!rawMml) return;

                let mml = rawMml
                  .replace(/«/g, '<')
                  .replace(/»/g, '>')
                  .replace(/&laquo;/g, '<')
                  .replace(/&raquo;/g, '>')
                  .replace(/¨/g, '"')
                  .replace(/&quot;/g, '"')
                  .replace(/§/g, "'");

                if (!mml.includes('xmlns=')) {
                  mml = mml.replace('<math', '<math xmlns="http://www.w3.org/1998/Math/MathML"');
                }

                if (window.MathJax && typeof window.MathJax.mathml2svg === 'function') {
                  try {
                    const mjNode = window.MathJax.mathml2svg(mml, { display: false });
                    const svgEl = mjNode ? mjNode.querySelector('svg') : null;
                    if (svgEl) {
                      if (!svgEl.getAttribute('xmlns')) {
                        svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
                      }
                      const wAttr = svgEl.getAttribute('width') || '2ex';
                      const hAttr = svgEl.getAttribute('height') || '2ex';
                      const wEx = parseFloat(wAttr) || 2;
                      const hEx = parseFloat(hAttr) || 2;
                      const style = svgEl.getAttribute('style') || '';
                      const vaMatch = style.match(/vertical-align:\s*(-?[\d.]+)ex/);
                      const vaEx = vaMatch ? parseFloat(vaMatch[1]) : 0;
                      const ratio = 8.5;

                      const wPx = Math.max(16, Math.round(wEx * ratio));
                      const hPx = Math.max(16, Math.round(hEx * ratio));
                      const bPx = Math.max(0, Math.round((hEx + vaEx) * ratio));

                      svgEl.setAttribute('width', String(wPx) + 'px');
                      svgEl.setAttribute('height', String(hPx) + 'px');
                      svgEl.setAttribute('xmlns:wrs', 'http://www.wiris.com/xml/cvs-extension');
                      svgEl.setAttribute('wrs:baseline', String(bPx));

                      const svgStr = svgEl.outerHTML;
                      const newSrc = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
                      if (img.src !== newSrc) {
                        img.src = newSrc;
                      }
                      img.style.verticalAlign = 'middle';
                      img.style.cursor = 'pointer';
                      img.style.maxWidth = 'none';
                    }
                  } catch (e) {
                    // ignore
                  }
                }
              });
            } catch {
              // ignore
            }
          };

          editor.on('init', () => {
            const currentInitialVal = valueRef.current;
            if (currentInitialVal) {
              isUpdatingRef.current = true;
              editor.setContent(currentInitialVal);
              isUpdatingRef.current = false;
            }
            updateWirisFormulaImages();
          });

          const syncContent = () => {
            if (!isUpdatingRef.current) {
              const content = editor.getContent();
              onChangeRef.current?.(content);
            }
            updateWirisFormulaImages();
          };

          editor.on('change keyup NodeChange undo redo blur SetContent ExecCommand', syncContent);

          if (window.MathJax?.startup?.promise) {
            window.MathJax.startup.promise.then(() => {
              updateWirisFormulaImages();
            });
          }
        },
      });

      return true;
    };

    if (!initEditor()) {
      checkInterval = setInterval(() => {
        if (window.tinymce && document.getElementById(editorId)) {
          clearInterval(checkInterval);
          initEditor();
        }
      }, 80);
    }

    return () => {
      if (checkInterval) clearInterval(checkInterval);
      if (window.tinymce) {
        try {
          const inst = window.tinymce.get(editorId);
          if (inst) {
            window.tinymce.remove(inst);
          }
        } catch {
          // ignore
        }
        editorInstanceRef.current = null;
      }
    };
  }, [editorId, compact, actualHeight, disabled]);

  // Sync content if value changes externally
  useEffect(() => {
    const editor = editorInstanceRef.current || (window.tinymce && window.tinymce.get(editorId));
    if (editor && editor.initialized) {
      try {
        const current = editor.getContent();
        if (value !== current) {
          isUpdatingRef.current = true;
          editor.setContent(value || '');
          isUpdatingRef.current = false;
        }
      } catch {
        // ignore
      }
    }
  }, [value, editorId]);

  return (
    <div className="w-full relative">
      <textarea
        id={editorId}
        defaultValue={value}
        className="w-full opacity-0 pointer-events-none absolute h-0"
      />
    </div>
  );
};
