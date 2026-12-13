import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  // Parse **bold**, *italic*, and `code` safely into React nodes
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong
          key={idx}
          className="font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return (
        <em key={idx} className="italic" style={{ color: 'var(--text-muted)' }}>
          {token.slice(1, -1)}
        </em>
      );
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded text-xs font-mono"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--accent-text)',
          }}
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let currentList: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (currentList.length === 0) return;
    blocks.push(
      <ul
        key={`${keyPrefix}-list`}
        className="space-y-1.5 list-disc pl-5 text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        {currentList.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ul>
    );
    currentList = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(`h3-${idx}`);
      blocks.push(
        <h3
          key={`h3-${idx}`}
          className="font-display text-base font-semibold pt-1"
          style={{ color: 'var(--text-primary)' }}
        >
          {renderInline(line.slice(4))}
        </h3>
      );
      return;
    }

    if (line.startsWith('#### ')) {
      flushList(`h4-${idx}`);
      blocks.push(
        <h4
          key={`h4-${idx}`}
          className="text-xs font-semibold pt-2"
          style={{ color: 'var(--accent-text)' }}
        >
          {renderInline(line.slice(5))}
        </h4>
      );
      return;
    }

    if (line.startsWith('- ')) {
      currentList.push(line.slice(2));
      return;
    }

    flushList(`p-${idx}`);
    blocks.push(
      <p
        key={`p-${idx}`}
        className="text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        {renderInline(line)}
      </p>
    );
  });

  flushList('end');

  return <div className="space-y-2.5">{blocks}</div>;
}
