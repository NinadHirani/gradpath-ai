# 📐 Structured Output Formatting — Fix & Complete Guide

## What's Already Working
- `**bold**` → `<strong>` ✅
- `## heading` / `### heading` → h2/h3 ✅
- ` - bullet` → `<ul><li>` ✅  
- Tables → HTML table ✅
- Code blocks → `<pre><code>` ✅
- Inline code → `<code>` ✅
- Mermaid diagrams → `.mermaid-diagram` block ✅

## What's Broken or Missing
- Italic `*text*` → not parsed ❌
- Numbered lists render as `<ul>` not `<ol>` ❌
- LaTeX `$formula$` → not rendered ❌
- Blockquotes `> text` → not parsed ❌
- `# h1` has no CSS style ❌
- `<li>` text color uses `--text-secondary` (too dim) ❌
- No `h1` CSS rule ❌
- No `blockquote` CSS rule ❌
- No `ol` CSS rule ❌
- Bold inside list items loses color ❌
- Paragraph spacing is 0.5rem — too tight for long explanations ❌

---

## Fix 1 — Update `parseMarkdown()` in `app/components/ChatPanel.tsx`

Replace the entire `parseMarkdown` function with this:

```ts
function parseMarkdown(content: string): string {
  let html = content;

  // ── 1. Protected blocks first (don't touch their internals) ──

  // Mermaid diagrams
  html = html.replace(
    /```mermaid\n?([\s\S]*?)```/g,
    '<pre class="mermaid-diagram"><code class="language-mermaid">$1</code></pre>'
  );

  // Code blocks (with language tag)
  html = html.replace(
    /```(\w*)\n?([\s\S]*?)```/g,
    '<pre><code class="language-$1">$2</code></pre>'
  );

  // Inline code (before bold/italic so backticks aren't affected)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // ── 2. LaTeX — inline and block ──
  // Block LaTeX: $$...$$
  html = html.replace(
    /\$\$([\s\S]*?)\$\$/g,
    '<div class="latex-block">\\[$1\\]</div>'
  );
  // Inline LaTeX: $...$
  html = html.replace(
    /\$([^$\n]+?)\$/g,
    '<span class="latex-inline">\\($1\\)</span>'
  );

  // ── 3. Blockquotes ──
  html = html.replace(
    /^&gt; (.+)$/gm,   // browser may encode > as &gt;
    '<blockquote>$1</blockquote>'
  );
  html = html.replace(
    /^> (.+)$/gm,
    '<blockquote>$1</blockquote>'
  );
  // Merge consecutive blockquote lines
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '\n');

  // ── 4. Headers ──
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm,  '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm,   '<h1>$1</h1>');

  // ── 5. Bold and italic ──
  // Bold italic: ***text***
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold: **text**
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Italic: *text* (single asterisk, not at start of line — avoid bullet collision)
  html = html.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');

  // ── 6. Tables ──
  const tableRegex = /(\|.+\|)\n(\|[-:\s|]+\|)\n((?:\|.+\|\n?)+)/g;
  html = html.replace(tableRegex, (match) => {
    const rows = match.trim().split('\n');
    if (rows.length < 2) return match;

    const headerCells = rows[0].split('|').filter(c => c.trim());
    let tableHtml = '<div class="table-wrapper"><table><thead><tr>';
    headerCells.forEach(cell => {
      tableHtml += `<th>${cell.trim()}</th>`;
    });
    tableHtml += '</tr></thead><tbody>';

    for (let i = 2; i < rows.length; i++) {
      const cells = rows[i].split('|').filter(c => c.trim());
      if (cells.length === 0) continue;
      tableHtml += '<tr>';
      cells.forEach(cell => {
        tableHtml += `<td>${cell.trim()}</td>`;
      });
      tableHtml += '</tr>';
    }
    tableHtml += '</tbody></table></div>';
    return tableHtml;
  });

  // ── 7. Lists ──

  // Ordered lists: lines starting with "1. " "2. " etc
  // Mark them distinctly before converting
  html = html.replace(/^\d+\. (.+)$/gm, '<oli>$1</oli>');

  // Unordered lists: • or - 
  html = html.replace(/^[•\-\*] (.+)$/gm, '<uli>$1</uli>');

  // Wrap consecutive <uli> in <ul>
  html = html.replace(/(<uli>[\s\S]*?<\/uli>\n?)+/g, (match) => {
    const items = match.trim().replace(/<uli>(.*?)<\/uli>/g, '<li>$1</li>');
    return `<ul>${items}</ul>`;
  });

  // Wrap consecutive <oli> in <ol>
  html = html.replace(/(<oli>[\s\S]*?<\/oli>\n?)+/g, (match) => {
    const items = match.trim().replace(/<oli>(.*?)<\/oli>/g, '<li>$1</li>');
    return `<ol>${items}</ol>`;
  });

  // ── 8. Paragraphs and line breaks ──
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br/>');
  html = '<p>' + html + '</p>';

  // ── 9. Clean up — remove <p> wrappers around block elements ──
  const blockTags = ['h1','h2','h3','pre','table','ul','ol','blockquote','div'];
  blockTags.forEach(tag => {
    html = html.replace(new RegExp(`<p>(<${tag}[\\s>])`, 'g'), '$1');
    html = html.replace(new RegExp(`(</${tag}>)</p>`, 'g'), '$1');
  });
  html = html.replace(/<p><\/p>/g, '');
  html = html.replace(/<p><br\/>/g, '<p>');
  html = html.replace(/<br\/><\/p>/g, '</p>');

  return html;
}
```

---

## Fix 2 — Add Missing CSS to `app/globals.css`

Add these rules after the existing `.markdown-content pre code` block (around line 1253):

```css
/* ── h1 (missing entirely) ── */
.markdown-content h1 {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 1.25rem 0 0.5rem;
  padding-bottom: 0.25rem;
  border-bottom: 1px solid var(--border-subtle);
}

/* ── Italic ── */
.markdown-content em {
  font-style: italic;
  color: var(--text-secondary);
}

/* ── Blockquotes ── */
.markdown-content blockquote {
  border-left: 3px solid var(--accent-blue);
  margin: 0.75rem 0;
  padding: 0.5rem 0.75rem 0.5rem 1rem;
  background: var(--bg-elevated);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  color: var(--text-secondary);
  font-style: italic;
}

/* ── Ordered lists (numbered) — currently missing ── */
.markdown-content ol {
  margin: 0.5rem 0;
  padding-left: 1.5rem;
  list-style-type: decimal;
}

/* ── Fix: li text should be text-primary not text-secondary ── */
/* Change the existing rule: */
.markdown-content li {
  margin: 0.25rem 0;
  color: var(--text-primary);   /* was: var(--text-secondary) — too dim */
  line-height: 1.6;
}

/* ── Fix: paragraph spacing — too tight for long explanations ── */
/* Change the existing rule: */
.markdown-content p {
  margin: 0.6rem 0;             /* was: 0.5rem — give it slightly more room */
  line-height: 1.7;
}

/* ── Table wrapper for horizontal scroll on mobile ── */
.markdown-content .table-wrapper {
  overflow-x: auto;
  margin: 0.75rem 0;
  border-radius: var(--radius-md);
}
.markdown-content .table-wrapper table {
  margin: 0;
}

/* ── LaTeX ── */
.markdown-content .latex-block {
  overflow-x: auto;
  margin: 0.75rem 0;
  padding: 0.5rem;
  background: var(--bg-elevated);
  border-radius: var(--radius-sm);
  text-align: center;
}
.markdown-content .latex-inline {
  font-style: italic;
}

/* ── Bold inside list items — keep primary color ── */
.markdown-content li strong {
  color: var(--text-primary);
  font-weight: 600;
}

/* ── h2 spacing fix — give more breathing room above ── */
/* Update existing rule: */
.markdown-content h2 {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 1.25rem 0 0.5rem;    /* was: 1rem — more separation from previous block */
  padding-bottom: 0.2rem;
  border-bottom: 1px solid var(--border-subtle);  /* subtle underline for sections */
}
```

---

## Fix 3 — Load KaTeX for LaTeX Rendering

The `.latex-block` and `.latex-inline` spans above use KaTeX notation.
You need to load KaTeX to actually render it.

### Step 3a — Add to `app/layout.tsx`
```tsx
// In the <head> section, add:
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css"
/>
<script
  defer
  src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"
/>
<script
  defer
  src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js"
  // This auto-scans the page and renders all \(...\) and \[...\]
/>
```

### Step 3b — Trigger render after messages update in `ChatPanel.tsx`
```ts
// Add this useEffect in ChatPanel, after the messages state:
useEffect(() => {
  if (typeof window !== "undefined" && (window as any).renderMathInElement) {
    const contentEl = document.querySelector(".chat-messages");
    if (contentEl) {
      (window as any).renderMathInElement(contentEl, {
        delimiters: [
          { left: "\\(", right: "\\)", display: false },  // inline
          { left: "\\[", right: "\\]", display: true },   // block
        ],
        throwOnError: false,
      });
    }
  }
}, [messages]);
```

---

## Fix 4 — Tell the AI When to Use Each Format Element

The AI needs explicit rules in the system prompt about WHEN to use formatting.
Add this to the `[RESPONSE RULES]` section in `buildUnifiedSystemPrompt()`:

```
FORMATTING RULES — use each element with purpose, not decoration:

Headers (## or ###):
  USE for: multi-section explanations, DeepExplore mode, step-by-step processes
  SKIP for: short answers, conversational replies, single-concept explanations
  NEVER use # (h1) — too large for chat

Bold (**text**):
  USE for: key terms being defined, the most important word in a sentence
  Max 3-4 bold phrases per response — if everything is bold, nothing is

Bullet lists (- item):
  USE for: listing 3+ parallel items, features, steps without strict order
  SKIP for: 2-item comparisons (just say "X does Y, while Z does W")
  NEVER use a list with only 1 item

Numbered lists (1. item):
  USE for: steps that must happen in order, ranked items
  SKIP for: everything else — default to bullets

Tables:
  USE for: comparing 2+ things side by side, feature matrices
  SKIP for: simple lists, single-column data

Italic (*text*):
  USE for: technical terms on first mention, titles, subtle emphasis
  SKIP for: general emphasis (use bold instead)

Blockquotes (> text):
  USE for: important definitions, key rules, exam-critical statements
  SKIP for: general content

Code blocks:
  USE for: any actual code, commands, file paths, SQL queries
  Always specify the language: ```python, ```sql, ```bash

LaTeX ($formula$):
  USE for: ALL mathematical expressions without exception
  Even simple ones: $O(n)$, $n^2$, $\frac{a}{b}$
  NEVER write math as plain text

Mermaid diagrams (```mermaid):
  USE for: any process, flow, state machine, architecture, lifecycle
  SKIP for: simple 2-step sequences (just describe it)

Paragraph length:
  Max 3-4 lines per paragraph in Study mode
  Split if it gets longer — white space is readable
  DeepExplore can have longer paragraphs for theoretical sections
```

---

## Fix 5 — Output Rules Per Intent Type

Different intents should produce different structure.
Add to the system prompt alongside energy/mode instructions:

```
STRUCTURE BY RESPONSE TYPE:

Conversational reply (greeting, casual, short question):
  → Plain text only. No headers. No bullets. Just talk.
  → Max 3 sentences.

Concept explanation (Study mode):
  → 1 line intuition
  → 1-2 paragraphs explanation  
  → Bold the key term on first use
  → 1 concrete example (use blockquote if it's a definition)
  → ⚠️ common mistake (inline, not a separate section)
  → Exam angle in last line if relevant

Concept explanation (DeepExplore mode):
  → Use ## headers for each section
  → Formal definition in blockquote
  → LaTeX for any math
  → Mermaid diagram if there's a process
  → Longer paragraphs are fine here

Step-by-step process:
  → Numbered list always
  → Each step: bold the action word
  → Code block if there's any syntax

Comparison (X vs Y):
  → Table always — never two bullet lists
  → 3-5 rows max, keep it scannable

Exam strategy / PYQ response:
  → Bullet list of high-priority topics
  → Bold the topic name, plain text for the detail
  → End with one concrete tip

Daily guidance / what to study:
  → Short intro line (no header)
  → Numbered list of tasks
  → Keep it under 150 words
```

---

## Summary — Files to Change

| File | What to change |
|---|---|
| `app/components/ChatPanel.tsx` | Replace `parseMarkdown()` with Fix 1 version |
| `app/globals.css` | Add all CSS from Fix 2 |
| `app/layout.tsx` | Add KaTeX CDN links (Fix 3a) |
| `app/components/ChatPanel.tsx` | Add KaTeX render useEffect (Fix 3b) |
| `lib/central-intelligence.ts` | Add Fix 4 + Fix 5 to RESPONSE RULES in `buildUnifiedSystemPrompt()` |

## What This Looks Like After

**Explanation with math:**
- `$O(n \log n)$` renders as actual formula, not raw text

**Numbered process:**
```
1. **Create** the connection string
2. **Initialize** the pool
3. **Query** using prepared statements
```
renders as a proper numbered list, not bullet points

**Comparison:**
| Feature | TCP | UDP |
renders as a clean table, not two messy bullet lists

**Definition:**
> A deadlock occurs when two or more processes are waiting indefinitely for resources held by each other.
renders as a highlighted blockquote, visually distinct from explanation text

**Conversational reply:**
Just plain text — no headers, no bullets, no structure. Just a human response.