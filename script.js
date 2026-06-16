/**
 * Scientific Calculator — state-driven logic (no eval).
 *
 * State variables:
 *   previousInput    — first operand stored when a binary operator is chosen
 *   currentInput     — string shown on screen (what the user is typing)
 *   activeOperator   — '+', '-', '*', '/', '^' (null when no pending operation)
 *   shouldResetInput — true after operator/equals; next digit starts a new number
 *   hasError         — true after invalid math; only Clear recovers
 *   scientificMode   — whether the advanced function panel is visible
 *   history            — array of { expression, result } for completed calculations
 *   historyOpen        — whether the history sidebar is visible
 */

const appShell = document.getElementById('app-shell');
const calculator = document.getElementById('calculator');
const display = document.getElementById('display');
const sciPanel = document.getElementById('sci-panel');
const historyPanel = document.getElementById('history-panel');
const historyList = document.getElementById('history-list');
const toggleSciButton = document.querySelector('[data-action="toggle-sci"]');
const toggleHistoryButton = document.querySelector('[data-action="toggle-history"]');

const PI_VALUE = 3.14159265;
const PI_STRING = String(PI_VALUE);
const HISTORY_STORAGE_KEY = 'calc-history';

// --- Calculator state -------------------------------------------------------

let previousInput = null;
let currentInput = '0';
let activeOperator = null;
let shouldResetInput = false;
let hasError = false;
let scientificMode = false;
let historyOpen = false;

/** Completed calculations — newest entries appear first. */
const history = [];

// --- Display helper ---------------------------------------------------------

/** Push currentInput to the screen. */
function updateDisplay() {
  display.textContent = currentInput;
}

/**
 * Convert a numeric result back to a display string.
 * Rounds away common floating-point noise (e.g. 0.1 + 0.2).
 */
function formatNumber(num) {
  if (!Number.isFinite(num)) {
    return 'Error';
  }
  const rounded = parseFloat(num.toPrecision(12));
  return String(rounded);
}

// --- Math -------------------------------------------------------------------

/**
 * Safely compute two operands with the given operator.
 * Returns null on division by zero so the caller can show "Error".
 */
function calculate(a, b, operator) {
  switch (operator) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      if (b === 0) {
        return null;
      }
      return a / b;
    case '^':
      return Math.pow(a, b);
    default:
      return b;
  }
}

/**
 * Apply a unary scientific function to the current display value.
 * Trig functions treat input as degrees for user friendliness.
 */
function applyUnary(fn) {
  if (hasError) {
    return;
  }

  const value = parseFloat(currentInput);
  let result;

  switch (fn) {
    case 'sqrt':
      if (value < 0) {
        setError();
        return;
      }
      result = Math.sqrt(value);
      break;
    case 'sin':
      result = Math.sin((value * Math.PI) / 180);
      break;
    case 'cos':
      result = Math.cos((value * Math.PI) / 180);
      break;
    case 'tan':
      result = Math.tan((value * Math.PI) / 180);
      break;
    case 'log':
      if (value <= 0) {
        setError();
        return;
      }
      result = Math.log10(value);
      break;
    case 'ln':
      if (value <= 0) {
        setError();
        return;
      }
      result = Math.log(value);
      break;
    default:
      return;
  }

  if (!Number.isFinite(result)) {
    setError();
    return;
  }

  currentInput = formatNumber(result);
  previousInput = parseFloat(currentInput);
  activeOperator = null;
  shouldResetInput = true;
  updateDisplay();

  addToHistory(buildUnaryExpression(fn, value), currentInput);
}

/** Enter an error state — display "Error" and block input until Clear. */
function setError() {
  currentInput = 'Error';
  hasError = true;
  previousInput = null;
  activeOperator = null;
  shouldResetInput = true;
  updateDisplay();
}

// --- Input handlers ---------------------------------------------------------

/**
 * Clear (C) — wipe all state and return to the default "0" screen.
 */
function clearAll() {
  previousInput = null;
  currentInput = '0';
  activeOperator = null;
  shouldResetInput = false;
  hasError = false;
  updateDisplay();
}

/**
 * Backspace (⌫) — remove the last character of currentInput.
 * If nothing remains, fall back to "0".
 */
function backspace() {
  if (hasError) {
    return;
  }

  if (currentInput.length <= 1) {
    currentInput = '0';
  } else {
    currentInput = currentInput.slice(0, -1);
  }

  updateDisplay();
}

/**
 * Digit or decimal point pressed.
 * Decimal protection: only one "." allowed per number being typed.
 */
function inputDigit(digit) {
  if (hasError) {
    return;
  }

  // After an operator or equals, start typing a brand-new number
  if (shouldResetInput) {
    if (digit === '.') {
      currentInput = '0.';
    } else {
      currentInput = digit;
    }
    shouldResetInput = false;
    updateDisplay();
    return;
  }

  if (digit === '.') {
    // Block a second decimal in the same number (e.g. "5.5.5")
    if (currentInput.includes('.')) {
      return;
    }
    currentInput += '.';
  } else if (currentInput === '0') {
    // Replace leading zero unless we're building "0.something"
    currentInput = digit;
  } else {
    currentInput += digit;
  }

  updateDisplay();
}

/**
 * Operator (+, -, *, /, ^) pressed.
 *
 * Chaining: if there is already a pending operation AND the user has typed
 * a second number, evaluate first (e.g. "5 + 5 +" → show 10, then wait for
 * the next operand with "+" still active).
 */
function inputOperator(operator) {
  if (hasError) {
    return;
  }

  const currentValue = parseFloat(currentInput);

  if (activeOperator !== null && !shouldResetInput) {
    // User finished the right-hand side — compute before switching operators
    const result = calculate(previousInput, currentValue, activeOperator);

    if (result === null || !Number.isFinite(result)) {
      setError();
      return;
    }

    previousInput = result;
    currentInput = formatNumber(result);
    updateDisplay();
  } else {
    // First operator, or operator pressed again without a new number yet
    previousInput = currentValue;
  }

  activeOperator = operator;
  shouldResetInput = true;
}

/**
 * Equals (=) — evaluate previousInput [activeOperator] currentInput.
 * If the user pressed "=" right after an operator (no new digits), reuse
 * previousInput as the right-hand side (e.g. "5 + =" → 10).
 */
function inputEquals() {
  if (hasError || activeOperator === null) {
    return;
  }

  const rightOperand = shouldResetInput
    ? previousInput
    : parseFloat(currentInput);

  const expression = buildBinaryExpression(previousInput, activeOperator, rightOperand);
  const result = calculate(previousInput, rightOperand, activeOperator);

  if (result === null || !Number.isFinite(result)) {
    setError();
    return;
  }

  currentInput = formatNumber(result);
  previousInput = result;
  activeOperator = null;
  shouldResetInput = true;
  updateDisplay();

  addToHistory(expression, currentInput);
}

/**
 * Percentage (%) — context-aware behavior:
 *   • With +/− pending: converts current entry to that % of the base operand.
 *   • With ×/÷ pending: divides current entry by 100 (factor form).
 *   • Otherwise: divides the display value by 100.
 */
function inputPercent() {
  if (hasError) {
    return;
  }

  const currentValue = parseFloat(currentInput);
  let result;

  if (activeOperator === '+' || activeOperator === '-') {
    result = previousInput * (currentValue / 100);
  } else if (activeOperator === '*' || activeOperator === '/') {
    result = currentValue / 100;
  } else {
    result = currentValue / 100;
  }

  currentInput = formatNumber(result);
  shouldResetInput = false;
  updateDisplay();
}

/** Toggle sign (+/−) on the number currently being entered. */
function toggleSign() {
  if (hasError) {
    return;
  }

  if (currentInput === '0') {
    return;
  }

  if (currentInput.startsWith('-')) {
    currentInput = currentInput.slice(1);
  } else {
    currentInput = `-${currentInput}`;
  }

  updateDisplay();
}

/** Insert the constant π into the display. */
function insertPi() {
  if (hasError) {
    return;
  }

  currentInput = PI_STRING;
  shouldResetInput = false;
  updateDisplay();
}

/** Expand or collapse the scientific function panel. */
function toggleScientificMode() {
  scientificMode = !scientificMode;
  calculator.classList.toggle('scientific-mode', scientificMode);
  sciPanel.setAttribute('aria-hidden', String(!scientificMode));
  toggleSciButton.setAttribute('aria-expanded', String(scientificMode));
}

// --- History ----------------------------------------------------------------

const UNARY_LABELS = {
  sqrt: '√',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  log: 'log',
  ln: 'ln',
};

/** Map internal operator symbols to display-friendly characters. */
function formatOperatorSymbol(operator) {
  const symbols = {
    '+': '+',
    '-': '−',
    '*': '×',
    '/': '÷',
    '^': '^',
  };
  return symbols[operator] || operator;
}

/** Build a human-readable expression string for binary calculations. */
function buildBinaryExpression(left, operator, right) {
  return `${formatNumber(left)} ${formatOperatorSymbol(operator)} ${formatNumber(right)} =`;
}

/** Build a human-readable expression string for unary calculations. */
function buildUnaryExpression(fn, value) {
  const label = UNARY_LABELS[fn] || fn;
  if (label === '√') {
    return `√(${formatNumber(value)}) =`;
  }
  return `${label}(${formatNumber(value)}) =`;
}

/** Append a successful calculation to history and refresh the panel. */
function addToHistory(expression, result) {
  history.unshift({ expression, result });
  renderHistory();
  saveHistoryToStorage();
}

/** Persist the current history array to LocalStorage. */
function saveHistoryToStorage() {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Storage may be unavailable (private mode) or full — ignore silently
  }
}

/** Validate a single history entry loaded from storage. */
function isValidHistoryItem(item) {
  return (
    item !== null
    && typeof item === 'object'
    && typeof item.expression === 'string'
    && typeof item.result === 'string'
  );
}

/**
 * Restore history from LocalStorage on app load.
 * First-time visitors have no saved data — the array stays empty.
 */
function loadHistoryFromStorage() {
  try {
    const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!saved) {
      return;
    }

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      return;
    }

    history.length = 0;
    parsed.forEach((item) => {
      if (isValidHistoryItem(item)) {
        history.push(item);
      }
    });
  } catch {
    // Corrupted JSON — discard bad data and start fresh
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

/** Rebuild the history list from the internal array. */
function renderHistory() {
  historyList.replaceChildren();

  if (history.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'history-empty';
    emptyItem.textContent = 'No calculations yet';
    historyList.appendChild(emptyItem);
    return;
  }

  history.forEach((item, index) => {
    const listItem = document.createElement('li');
    listItem.className = 'history-item';
    listItem.dataset.index = String(index);
    listItem.setAttribute('role', 'button');
    listItem.setAttribute('tabindex', '0');
    listItem.setAttribute('aria-label', `Use result ${item.result} from ${item.expression}`);

    const expressionEl = document.createElement('span');
    expressionEl.className = 'history-expression';
    expressionEl.textContent = item.expression;

    const resultEl = document.createElement('span');
    resultEl.className = 'history-result';
    resultEl.textContent = item.result;

    listItem.append(expressionEl, resultEl);
    historyList.appendChild(listItem);
  });
}

/** Wipe all recorded history entries. */
function clearHistory() {
  history.length = 0;
  renderHistory();

  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Slide the history sidebar open or closed. */
function toggleHistoryPanel() {
  historyOpen = !historyOpen;
  appShell.classList.toggle('history-open', historyOpen);
  historyPanel.setAttribute('aria-hidden', String(!historyOpen));
  toggleHistoryButton.setAttribute('aria-expanded', String(historyOpen));
}

/**
 * Load a historical result into the calculator display.
 * Resets the state machine so a fresh calculation can begin from that number.
 */
function loadFromHistory(index) {
  const item = history[index];
  if (!item) {
    return;
  }

  currentInput = item.result;
  previousInput = parseFloat(item.result);
  activeOperator = null;
  shouldResetInput = true;
  hasError = false;
  updateDisplay();
}

// --- Action dispatch (shared by click + keyboard) ---------------------------

/**
 * Route a button's data-action / data-value / data-fn into the state machine.
 * Both mouse clicks and keyboard shortcuts call this same function.
 */
function dispatchAction(action, value, fn) {
  if (action === 'toggle-history') {
    toggleHistoryPanel();
  } else if (action === 'toggle-sci') {
    toggleScientificMode();
  } else if (action === 'clear-history') {
    clearHistory();
  } else if (action === 'clear') {
    clearAll();
  } else if (action === 'backspace') {
    backspace();
  } else if (action === 'equals') {
    inputEquals();
  } else if (action === 'unary' && fn) {
    applyUnary(fn);
  } else if (action === 'percent') {
    inputPercent();
  } else if (action === 'negate') {
    toggleSign();
  } else if (action === 'constant' && value === 'pi') {
    insertPi();
  } else if (value === '.') {
    inputDigit('.');
  } else if (value && '0123456789'.includes(value)) {
    inputDigit(value);
  } else if (value && '+-*/^'.includes(value)) {
    inputOperator(value);
  }
}

/** Run the logic tied to a keypad button element. */
function handleButton(button) {
  dispatchAction(button.dataset.action, button.dataset.value, button.dataset.fn);
}

/** Find the on-screen button that matches a keyboard mapping. */
function findButtonForMapping(mapping) {
  if (mapping.action) {
    const selector = mapping.fn
      ? `[data-action="${mapping.action}"][data-fn="${mapping.fn}"]`
      : `[data-action="${mapping.action}"]`;
    return calculator.querySelector(selector);
  }
  if (mapping.value !== undefined) {
    return calculator.querySelector(`[data-value="${mapping.value}"]`);
  }
  return null;
}

// --- Keyboard support -------------------------------------------------------

/** Tracks which button is visually pressed per physical key (cleared on keyup). */
const keyboardPressedButtons = new Map();

/**
 * Translate a KeyboardEvent into a calculator action/value, or null if ignored.
 * Supports main keyboard and numpad keys.
 */
function resolveKeyboardMapping(event) {
  const { key, code } = event;

  if (key >= '0' && key <= '9') {
    return { value: key };
  }

  switch (key) {
    case '.':
      return { value: '.' };
    case '+':
      return { value: '+' };
    case '-':
      return { value: '-' };
    case '*':
      return { value: '*' };
    case '/':
      return { value: '/' };
    case '^':
      return { value: '^' };
    case '%':
      return { action: 'percent' };
    case 'Enter':
    case '=':
      return { action: 'equals' };
    case 'Backspace':
      return { action: 'backspace' };
    case 'Escape':
      return { action: 'clear' };
    case 'c':
    case 'C':
      return { action: 'clear' };
    default:
      break;
  }

  switch (code) {
    case 'Numpad0':
    case 'Numpad1':
    case 'Numpad2':
    case 'Numpad3':
    case 'Numpad4':
    case 'Numpad5':
    case 'Numpad6':
    case 'Numpad7':
    case 'Numpad8':
    case 'Numpad9':
      return { value: code.slice(6) };
    case 'NumpadDecimal':
      return { value: '.' };
    case 'NumpadAdd':
      return { value: '+' };
    case 'NumpadSubtract':
      return { value: '-' };
    case 'NumpadMultiply':
      return { value: '*' };
    case 'NumpadDivide':
      return { value: '/' };
    case 'NumpadEnter':
      return { action: 'equals' };
    default:
      return null;
  }
}

document.addEventListener('keydown', (event) => {
  if (event.repeat) {
    return;
  }

  const mapping = resolveKeyboardMapping(event);
  if (!mapping) {
    return;
  }

  // Stop Enter, /, Backspace, etc. from triggering browser shortcuts
  event.preventDefault();

  const button = findButtonForMapping(mapping);
  if (button) {
    button.classList.add('pressed');
    keyboardPressedButtons.set(event.code, button);
  }

  dispatchAction(mapping.action, mapping.value, mapping.fn);
});

document.addEventListener('keyup', (event) => {
  const button = keyboardPressedButtons.get(event.code);
  if (!button) {
    return;
  }

  button.classList.remove('pressed');
  keyboardPressedButtons.delete(event.code);
});

// --- Mouse / touch wiring ---------------------------------------------------

appShell.addEventListener('click', (event) => {
  const historyItem = event.target.closest('.history-item');
  if (historyItem) {
    loadFromHistory(Number(historyItem.dataset.index));
    return;
  }

  const button = event.target.closest('.btn, .btn-toggle-sci, .btn-toggle-history, .btn-clear-history');
  if (!button) {
    return;
  }

  handleButton(button);
});

// --- Initialize -------------------------------------------------------------

loadHistoryFromStorage();
renderHistory();
