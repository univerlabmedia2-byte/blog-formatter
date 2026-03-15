// ===== Toast UI Editor 초기화 =====
const colorSyntaxPlugin =
  (toastui.Editor.plugin && toastui.Editor.plugin.colorSyntax) ||
  window.toastuiEditorPluginColorSyntax;

const plugins = [];
if (colorSyntaxPlugin) {
  plugins.push(colorSyntaxPlugin);
  console.log('color-syntax 플러그인 로드 성공');
} else {
  console.warn('color-syntax 플러그인을 찾을 수 없습니다');
}

const editor = new toastui.Editor({
  el: document.querySelector('#editor'),
  height: '100%',
  initialEditType: 'wysiwyg',
  previewStyle: 'vertical',
  usageStatistics: false,
  placeholder: '여기에 블로그 글을 작성하세요...',
  plugins: plugins,
  toolbarItems: [
    ['heading', 'bold', 'italic', 'strike'],
    ['hr', 'quote'],
    ['ul', 'ol'],
    ['table', 'link'],
    ['scrollSync'],
  ],
});

// ===== 글자 수 실시간 업데이트 =====
const charCount = document.getElementById('charCount');

editor.on('change', () => {
  const text = editor.getMarkdown();
  charCount.textContent = `${text.length}자`;
});

// ===== rgb → hex 변환 =====
function rgbToHex(rgb) {
  if (!rgb) return null;
  // 이미 hex 형태면 그대로 반환
  if (rgb.startsWith('#')) return rgb;
  // rgb(r, g, b) 또는 rgba(r, g, b, a) 파싱
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return rgb;
  const r = parseInt(match[1]);
  const g = parseInt(match[2]);
  const b = parseInt(match[3]);
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

// ===== 네이버 호환 HTML 정제 =====
function sanitizeForNaver(html) {
  const container = document.createElement('div');
  container.innerHTML = html;

  // Toast UI 내부 class 속성 제거
  container.querySelectorAll('[class]').forEach((el) => {
    el.removeAttribute('class');
  });

  // ProseMirror data-* 속성 제거
  container.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      if (attr.name.startsWith('data-')) {
        el.removeAttribute(attr.name);
      }
    });
  });

  // style 속성 중 네이버가 허용하는 것만 유지 + 색상을 hex로 변환
  container.querySelectorAll('[style]').forEach((el) => {
    const s = el.style;
    const parts = [];

    if (s.color) parts.push(`color: ${rgbToHex(s.color)}`);
    if (s.backgroundColor) parts.push(`background-color: ${rgbToHex(s.backgroundColor)}`);
    if (s.fontWeight) parts.push(`font-weight: ${s.fontWeight}`);
    if (s.fontStyle) parts.push(`font-style: ${s.fontStyle}`);
    if (s.textDecoration) parts.push(`text-decoration: ${s.textDecoration}`);
    if (s.textAlign) parts.push(`text-align: ${s.textAlign}`);
    if (s.fontSize) parts.push(`font-size: ${s.fontSize}`);

    if (parts.length > 0) {
      el.setAttribute('style', parts.join('; '));
    } else {
      el.removeAttribute('style');
    }
  });

  // color-syntax 플러그인이 <span> 태그에 color를 넣으므로,
  // 네이버가 인식하는 <font color=""> 태그로도 변환
  container.querySelectorAll('span[style]').forEach((span) => {
    const color = span.style.color;
    if (color && !span.style.backgroundColor) {
      const font = document.createElement('font');
      font.setAttribute('color', rgbToHex(color));
      font.innerHTML = span.innerHTML;
      span.parentNode.replaceChild(font, span);
    }
  });

  return container.innerHTML;
}

// ===== 클립보드 복사 =====
const copyHtmlBtn = document.getElementById('copyHtmlBtn');
const copyTextBtn = document.getElementById('copyTextBtn');

copyHtmlBtn.addEventListener('click', async () => {
  const html = editor.getHTML();
  const plainText = editor.getMarkdown();
  const cleanedHtml = sanitizeForNaver(html);

  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([cleanedHtml], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
      }),
    ]);
    showFeedback(copyHtmlBtn, '복사 완료!');
  } catch (err) {
    fallbackCopyHtml(cleanedHtml);
    showFeedback(copyHtmlBtn, '복사 완료!');
  }
});

copyTextBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(editor.getMarkdown());
    showFeedback(copyTextBtn, '복사 완료!');
  } catch (err) {
    fallbackCopyText(editor.getMarkdown());
    showFeedback(copyTextBtn, '복사 완료!');
  }
});

// ===== 폴백 =====
function fallbackCopyHtml(html) {
  const container = document.createElement('div');
  container.innerHTML = html;
  container.style.position = 'fixed';
  container.style.opacity = '0';
  container.style.pointerEvents = 'none';
  document.body.appendChild(container);

  const range = document.createRange();
  range.selectNodeContents(container);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  document.execCommand('copy');
  sel.removeAllRanges();
  document.body.removeChild(container);
}

function fallbackCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

// ===== UI 피드백 =====
function showFeedback(btn, message) {
  const original = btn.textContent;
  btn.textContent = message;
  btn.classList.add('copied');
  setTimeout(() => {
    btn.textContent = original;
    btn.classList.remove('copied');
  }, 2000);
}
