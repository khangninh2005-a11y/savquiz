import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    MathJax?: any;
  }
}

interface MathRendererProps {
  content: string;
  isBase64?: boolean;
  className?: string;
}

export const safeDecodeBase64 = (str: string): string => {
  if (!str || typeof str !== 'string') return '';
  const trimmed = str.trim();
  // If it contains HTML tags, spaces, newlines, or is too short, it is NOT base64 encoded data
  if (trimmed.includes('<') || trimmed.includes(' ') || trimmed.includes('\n') || trimmed.length < 16) {
    return str;
  }
  // Check if string matches base64 pattern and valid length multiple of 4
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(trimmed) || trimmed.length % 4 !== 0) {
    return str;
  }
  try {
    const decoded = decodeURIComponent(
      atob(trimmed)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    // Sanity check: decoded string must be valid printable text with no control characters
    if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(decoded)) {
      return str;
    }
    return decoded;
  } catch {
    return str;
  }
};

export const formatMathContent = (content: string): string => {
  if (!content || typeof content !== 'string') return '';
  const trimmed = content.trim();

  // If already MathML or already has LaTeX delimiters ($ or \( or \[) or Wiris image
  if (
    trimmed.includes('<math') ||
    trimmed.includes('$') ||
    trimmed.includes('\\(') ||
    trimmed.includes('\\[') ||
    trimmed.includes('class="Wirisformula"')
  ) {
    return content;
  }

  // Check if it has LaTeX commands like \frac, \sqrt, \alpha, \sum, \pm, \in, \vec, etc.
  const hasLatexCmd = /\\[a-zA-Z]+/.test(trimmed);
  // Check if it has math exponents/subscripts like x^2, x_1
  const hasSubSup = /([a-zA-Z0-9]\^[0-9a-zA-Z{}]|[a-zA-Z0-9]_[0-9a-zA-Z{}])/.test(trimmed);

  if ((hasLatexCmd || hasSubSup) && !trimmed.includes('<') && !trimmed.includes('>')) {
    return `$${trimmed}$`;
  }

  return content;
};

export const MathRenderer: React.FC<MathRendererProps> = ({
  content,
  isBase64 = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const decoded = isBase64 ? safeDecodeBase64(content) : content;
  const rawHtml = formatMathContent(decoded);

  useEffect(() => {
    // Ensure MathJax 3 is loaded if not already
    if (!window.MathJax) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-svg.js';
      script.async = true;
      document.head.appendChild(script);
    }

    const doTypeset = () => {
      if (window.MathJax && window.MathJax.typesetPromise && containerRef.current) {
        window.MathJax.typesetPromise([containerRef.current]).catch((err: any) =>
          console.warn('MathJax typeset error:', err)
        );
      }
    };

    if (window.MathJax && window.MathJax.typesetPromise) {
      doTypeset();
    } else {
      const timer = setInterval(() => {
        if (window.MathJax && window.MathJax.typesetPromise) {
          clearInterval(timer);
          doTypeset();
        }
      }, 100);
      return () => clearInterval(timer);
    }
  }, [rawHtml]);

  return (
    <div
      ref={containerRef}
      className={`math-content prose prose-slate max-w-none dark:prose-invert ${className}`}
      dangerouslySetInnerHTML={{ __html: rawHtml }}
    />
  );
};
