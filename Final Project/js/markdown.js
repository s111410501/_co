(function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Clean lightweight syntax highlighter (safe on already-escaped text)
  function highlightLine(rawLine, lang) {
    let line = escapeHtml(rawLine);
    const l = (lang || '').toLowerCase();

    // Comments first (split so keywords inside comments aren't colored)
    let commentPart = '';
    if (l === 'python' || l === 'py' || l === 'bash' || l === 'sh') {
      const m = line.match(/(#.*)$/);
      if (m && !line.slice(0, m.index).includes('&quot;')) {
        commentPart = `<span class="tok-cmt">${m[1]}</span>`;
        line = line.slice(0, m.index);
      }
    } else if (l === 'lean') {
      const m = line.match(/(--.*)$/);
      if (m) {
        commentPart = `<span class="tok-cmt">${m[1]}</span>`;
        line = line.slice(0, m.index);
      }
    } else if (l === 'hdl' || l === 'asm' || l === 'jack' || l === 'vm' || l === 'js' || l === 'javascript') {
      const m = line.match(/(\/\/.*|\/\*.*\*\/)$/);
      if (m) {
        commentPart = `<span class="tok-cmt">${m[1]}</span>`;
        line = line.slice(0, m.index);
      }
    }

    // Highlight strings
    line = line.replace(/(&quot;[^&]*?&quot;|'[^']*?')/g, '<span class="tok-str">$1</span>');

    // Language-specific keywords
    let kwRegex = null;
    if (l === 'python' || l === 'py') {
      kwRegex = /\b(def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|try|except|with|yield|lambda|pass|break|continue|True|False|None|raise|assert)\b/g;
    } else if (l === 'lean') {
      kwRegex = /\b(def|theorem|lemma|inductive|structure|match|with|where|fun|let|in|if|then|else|by|intro|intros|rfl|simp|rw|exact|apply|cases|induction|namespace|end|open|import|deriving|Prop|Type|Nat|Bool|List|Option|String|#eval|#check|example)\b/g;
    } else if (l === 'hdl') {
      kwRegex = /\b(CHIP|IN|OUT|PARTS|BUILTIN|CLOCKED)\b/g;
    } else if (l === 'asm') {
      kwRegex = /\b(JGT|JEQ|JGE|JLT|JNE|JLE|JMP|AMD|AM|AD|MD|A|D|M)\b/g;
      line = line.replace(/(@[A-Za-z0-9_.$]+)/g, '<span class="tok-fn">$1</span>');
      line = line.replace(/^(\s*\([A-Za-z0-9_.$]+\))/g, '<span class="tok-op">$1</span>');
    } else if (l === 'jack') {
      kwRegex = /\b(class|constructor|function|method|field|static|var|int|char|boolean|void|true|false|null|this|let|do|if|else|while|return)\b/g;
    } else if (l === 'vm') {
      kwRegex = /\b(push|pop|add|sub|neg|eq|gt|lt|and|or|not|label|goto|if-goto|function|call|return|constant|local|argument|this|that|temp|pointer|static)\b/g;
    }

    if (kwRegex) {
      // Avoid replacing inside already-wrapped span tags
      line = line.replace(/(<span[^>]*>.*?<\/span>)|([^\<]+)/g, (m, span, text) => {
        if (span) return span;
        let t = text.replace(kwRegex, '<span class="tok-kw">$1</span>');
        t = t.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
        return t;
      });
    } else {
      line = line.replace(/(<span[^>]*>.*?<\/span>)|([^\<]+)/g, (m, span, text) => {
        if (span) return span;
        return text.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
      });
    }

    return line + commentPart;
  }

  function renderCodeTable(code, lang) {
    const lines = String(code || '').replace(/\r\n/g, '\n').split('\n');
    const rows = lines.map((ln, idx) =>
      `<tr><td class="code-line-no">${idx + 1}</td><td class="code-line-src">${highlightLine(ln, lang)}</td></tr>`
    ).join('');
    return `<table class="code-table"><tbody>${rows}</tbody></table>`;
  }

  function prettifyMath(expr) {
    return expr
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\bar\{([^}]+)\}/g, '¬($1)')
      .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
      .replace(/\\sum/g, 'Σ')
      .replace(/\\times/g, '×')
      .replace(/\\cdot/g, '·')
      .replace(/\\ldots|\\dots/g, '…')
      .replace(/\\le/g, '≤')
      .replace(/\\ge/g, '≥')
      .replace(/\\neq/g, '≠')
      .replace(/\\approx/g, '≈')
      .replace(/\\infty/g, '∞')
      .replace(/\\lambda/g, 'λ')
      .replace(/\\alpha/g, 'α')
      .replace(/\\beta/g, 'β')
      .replace(/\\land/g, '∧')
      .replace(/\\lor/g, '∨')
      .replace(/\\neg/g, '¬')
      .replace(/\\in\b/g, '∈')
      .replace(/\\forall/g, '∀')
      .replace(/\\exists/g, '∃')
      .replace(/\\to|\\rightarrow/g, '→')
      .replace(/\\Rightarrow/g, '⇒')
      .replace(/\\log_2/g, 'log₂')
      .replace(/\\log/g, 'log')
      .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
      .replace(/\^([a-zA-Z0-9])/g, '<sup>$1</sup>')
      .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
      .replace(/_([a-zA-Z0-9])/g, '<sub>$1</sub>');
  }

  function renderInline(text) {
    // Protect inline code spans first
    const codeTokens = [];
    let s = text.replace(/`([^`]+)`/g, (_, c) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code>${escapeHtml(c)}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    // Escape remaining HTML
    s = escapeHtml(s);

    // Inline math $...$
    s = s.replace(/\$([^$\n]+?)\$/g, (_, m) => `<span class="math-inline"><code>${prettifyMath(m)}</code></span>`);

    // Markdown links [label](url)
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<strong>$1</strong>');

    // Autolinks <https://...>
    s = s.replace(/&lt;(https?:\/\/[^&]+)&gt;/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');

    // Bare URLs (not already in href="...")
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');

    // Bold & Italic
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

    // Restore inline code
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)]);
    return s;
  }

  function renderMarkdown(md) {
    if (!md) return '<p class="text-muted">（無說明文件）</p>';
    const lines = String(md).replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Empty line
      if (/^\s*$/.test(line)) {
        i++;
        continue;
      }

      // Fenced code block
      const fenceMatch = line.match(/^```(\w*)/);
      if (fenceMatch) {
        const lang = fenceMatch[1] || '';
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) {
          buf.push(lines[i]);
          i++;
        }
        i++; // skip closing ```
        const highlighted = buf.map(l => highlightLine(l, lang)).join('\n');
        out.push(`<pre><code class="lang-${escapeHtml(lang)}">${highlighted}</code></pre>`);
        continue;
      }

      // Display math block $$ ... $$
      if (/^\s*\$\$\s*$/.test(line)) {
        const buf = [];
        i++;
        while (i < lines.length && !/^\s*\$\$\s*$/.test(lines[i])) {
          buf.push(lines[i]);
          i++;
        }
        i++;
        out.push(`<blockquote><code>${prettifyMath(escapeHtml(buf.join(' ')))}</code></blockquote>`);
        continue;
      }

      // Horizontal rule
      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
        out.push('<hr />');
        i++;
        continue;
      }

      // Headings
      const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        out.push(`<h${level}>${renderInline(hMatch[2].trim())}</h${level}>`);
        i++;
        continue;
      }

      // Blockquote
      if (/^\s*>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          buf.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out.push(`<blockquote>${buf.map(renderInline).join('<br />')}</blockquote>`);
        continue;
      }

      // Table (header + |---| separator)
      if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
        const parseRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const headers = parseRow(line);
        i += 2; // skip header & separator
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && !/^\s*$/.test(lines[i])) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        const thead = `<thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${rows.map(r => `<tr>${headers.map((_, ci) => `<td>${renderInline(r[ci] || '')}</td>`).join('')}</tr>`).join('')}</tbody>`;
        out.push(`<div class="md-table-wrap"><table>${thead}${tbody}</table></div>`);
        continue;
      }

      // Unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*+]\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ul>${items.join('')}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ol>${items.join('')}</ol>`);
        continue;
      }

      // Paragraph
      const pBuf = [];
      while (
        i < lines.length &&
        !/^\s*$/.test(lines[i]) &&
        !/^```/.test(lines[i]) &&
        !/^#{1,4}\s/.test(lines[i]) &&
        !/^\s*>\s?/.test(lines[i]) &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !/^\s*([-*_])\1{2,}\s*$/.test(lines[i])
      ) {
        if (lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) break;
        pBuf.push(lines[i]);
        i++;
      }
      out.push(`<p>${pBuf.map(renderInline).join('<br />')}</p>`);
    }

    return out.join('\n');
  }

  window.MarkdownKit = {
    escapeHtml,
    renderMarkdown,
    renderCodeTable,
  };
})();
