// Type declarations for third-party modules that ship without TypeScript types.
// The Text Editor loads the draft-js packages with dynamic import() and casts them to
// its own EditorDeps type, and the Code Snippet uses the react-syntax-highlighter ESM
// entry points, which @types/react-syntax-highlighter would not cover anyway.

declare module 'draft-js';
declare module 'react-draft-wysiwyg';
declare module 'draftjs-to-html';
declare module 'html-to-draftjs';

declare module 'react-syntax-highlighter/dist/esm/default-highlight' {
  import type { ComponentType, CSSProperties, ReactNode } from 'react';
  const SyntaxHighlighter: ComponentType<{
    language?: string;
    style?: Record<string, CSSProperties>;
    children?: ReactNode;
    [key: string]: unknown;
  }>;
  export default SyntaxHighlighter;
}

declare module 'react-syntax-highlighter/dist/esm/styles/hljs' {
  import type { CSSProperties } from 'react';
  export const atomOneLight: Record<string, CSSProperties>;
  export const atomOneDark: Record<string, CSSProperties>;
}
