declare module 'draft-js';
declare module 'react-draft-wysiwyg';
declare module 'draftjs-to-html';
declare module 'html-to-draftjs';
declare module '*.css';

declare module 'react-syntax-highlighter/dist/esm/light' {
  import type { ComponentType, CSSProperties, ReactNode } from 'react';
  const SyntaxHighlighter: ComponentType<{
    language?: string;
    style?: Record<string, CSSProperties>;
    children?: ReactNode;
    [key: string]: unknown;
  }> & { registerLanguage: (name: string, language: unknown) => void };
  export default SyntaxHighlighter;
}

declare module 'react-syntax-highlighter/dist/esm/languages/hljs/*' {
  const language: unknown;
  export default language;
}

declare module 'react-syntax-highlighter/dist/esm/styles/hljs' {
  import type { CSSProperties } from 'react';
  export const atomOneLight: Record<string, CSSProperties>;
  export const atomOneDark: Record<string, CSSProperties>;
}
