window.Keyboard = (function () {
/**
 * keyboard.js
 * ---------------------------------------------------------------------------
 * Builds and manages the on-screen animated keyboard. Colors keys as
 * correct / present / absent and never downgrades a key's best-known status.
 * ---------------------------------------------------------------------------
 */

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['BACKSPACE', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'ENTER'],
];

const STATUS_RANK = { absent: 1, present: 2, correct: 3 };

let keyEls = new Map();

function buildKeyboard(container, onKeyPress) {
  container.innerHTML = '';
  keyEls = new Map();

  ROWS.forEach(row => {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    row.forEach(key => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isWide = key === 'ENTER' || key === 'BACKSPACE';
      btn.className = 'kb-key' + (isWide ? ' kb-key--wide' : '');
      btn.dataset.key = key;
      btn.setAttribute('aria-label', key === 'BACKSPACE' ? 'Backspace' : key);

      if (key === 'BACKSPACE') {
        btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 14.59L18.59 19 14 14.41 9.41 19 8 17.59 12.59 13 8 8.41 9.41 7 14 11.59 18.59 7 20 8.41 15.41 13 20 17.59z"/></svg>';
      } else {
        btn.textContent = key === 'ENTER' ? 'ENTER' : key;
      }

      btn.addEventListener('click', () => onKeyPress(key));
      rowEl.appendChild(btn);
      keyEls.set(key, btn);
    });
    container.appendChild(rowEl);
  });
}

/**
 * Update a single letter's visual status, only ever upgrading
 * (absent < present < correct) so a later gray guess can't erase a
 * previously-known green letter.
 */
function setKeyStatus(letter, status) {
  const btn = keyEls.get(letter.toUpperCase());
  if (!btn) return;
  const current = btn.dataset.status;
  if (current && STATUS_RANK[current] >= STATUS_RANK[status]) return;
  btn.dataset.status = status;
  btn.classList.remove('kb-key--absent', 'kb-key--present', 'kb-key--correct');
  btn.classList.add(`kb-key--${status}`);
}

function pressAnimation(key) {
  const btn = keyEls.get(key.toUpperCase());
  if (!btn) return;
  btn.classList.remove('kb-key--pressed');
  void btn.offsetWidth;
  btn.classList.add('kb-key--pressed');
}

function resetKeyboard() {
  keyEls.forEach(btn => {
    delete btn.dataset.status;
    btn.classList.remove('kb-key--absent', 'kb-key--present', 'kb-key--correct');
  });
}

  return { buildKeyboard, setKeyStatus, pressAnimation, resetKeyboard };
})();
