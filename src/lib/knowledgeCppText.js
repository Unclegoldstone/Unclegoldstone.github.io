const keywords = new Set(['auto', 'const', 'constexpr', 'void', 'return', 'if', 'else', 'for', 'while', 'true', 'false', 'nullptr']);

export function tokenizeCpp(text) {
  const result = [];
  const tokens = /[A-Za-z_]\w*|\d+(?:\.\d+)?|[^\w\s]/g;
  let offset = 0;
  for (const match of text.matchAll(tokens)) {
    if (match.index > offset) result.push({ text: text.slice(offset, match.index), kind: '' });
    const value = match[0], suffix = text.slice(match.index + value.length);
    let kind = 'punctuation';
    if (keywords.has(value)) kind = 'keyword';
    else if (/^[A-Z]/.test(value)) kind = 'type';
    else if (/^[a-z_]/.test(value)) kind = /^\s*\(/.test(suffix) ? 'function' : 'variable';
    else if (/^\d/.test(value)) kind = 'number';
    result.push({ text: value, kind });
    offset = match.index + value.length;
  }
  if (offset < text.length) result.push({ text: text.slice(offset), kind: '' });
  return result;
}

export function renderCppText(container, text, fullText = text) {
  const source = fullText.startsWith(text) ? fullText : text;
  let remaining = text.length;
  const visible = [];
  for (const token of tokenizeCpp(source)) {
    if (remaining <= 0) break;
    const part = token.text.slice(0, remaining);
    remaining -= part.length;
    visible.push({ text: part, kind: token.kind });
  }
  container.replaceChildren(...visible.map(token => {
    if (!token.kind) return document.createTextNode(token.text);
    const span = document.createElement('span');
    span.className = `code-${token.kind}`;
    span.textContent = token.text;
    return span;
  }));
}
