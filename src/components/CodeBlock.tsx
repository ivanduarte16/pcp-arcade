import React from 'react';

interface CodeBlockProps {
  code: string;
  lang: 'java' | 'c' | null;
}

const KEYWORDS = new Set([
  'class', 'extends', 'implements', 'public', 'private', 'protected', 'static',
  'final', 'volatile', 'synchronized', 'void', 'int', 'long', 'double', 'float',
  'boolean', 'return', 'new', 'if', 'else', 'for', 'while', 'do', 'this', 'null',
  'true', 'false', 'try', 'catch', 'MPI_COMM_WORLD', 'MPI_INT', 'MPI_DOUBLE',
  'MPI_SUM', 'MPI_ANY_SOURCE', 'MPI_ANY_TAG', 'MPI_SOURCE',
]);

function highlightLine(line: string): React.ReactNode {
  const commentIdx = line.indexOf('//');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens = codePart.split(/(\s+|"(?:[^"\\]|\\.)*"|[(){}[\];,.=<>!+\-*/%:]+)/g);

  return (
    <>
      {tokens.map((tok, i) => {
        if (!tok) return null;
        if (tok.startsWith('"') && tok.endsWith('"')) {
          return (
            <span key={i} className="tok-str">
              {tok}
            </span>
          );
        }
        if (KEYWORDS.has(tok)) {
          return (
            <span key={i} className="tok-kw">
              {tok}
            </span>
          );
        }
        if (/^\d+(\.\d+)?[Ll]?$/.test(tok)) {
          return (
            <span key={i} className="tok-num">
              {tok}
            </span>
          );
        }
        if (tok.startsWith('MPI_')) {
          return (
            <span key={i} className="tok-mpi">
              {tok}
            </span>
          );
        }
        return <React.Fragment key={i}>{tok}</React.Fragment>;
      })}
      {commentPart && <span className="tok-cmt">{commentPart}</span>}
    </>
  );
}

export function CodeBlock({ code, lang }: CodeBlockProps) {
  const lines = code.split('\n');
  return (
    <div className="code-frame">
      <div className="code-frame-bar">
        <span className="code-dot dot-mag" />
        <span className="code-dot dot-org" />
        <span className="code-dot dot-grn" />
        <span className="code-lang">{lang === 'c' ? 'C / MPI' : 'JAVA'}</span>
      </div>
      <pre className="code-pre">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="code-line">
              {highlightLine(line)}
              {i < lines.length - 1 ? '\n' : ''}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
