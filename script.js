const expressionDisplay = document.getElementById('expressionDisplay');
const resultPreview = document.getElementById('resultPreview');
const displayInfo = document.getElementById('displayInfo');
const calculatorKeys = document.getElementById('calculatorKeys');
const historyToggleButton = document.getElementById('historyToggle');
const historyModal = document.getElementById('historyModal');
const historyModalClose = document.getElementById('historyModalClose');
const historyModalClear = document.getElementById('historyModalClear');
const historyModalList = document.getElementById('historyModalList');

const STORAGE_HISTORY_KEY = 'sanguineCalcHistory';

let expression = '';
let history = [];
let justCalculated = false;

function initCalculator() {
  history = loadHistory();
  updateDisplay();
}

function updateDisplay() {
  expressionDisplay.textContent = expression || '0';
  const preview = expression.trim() ? evaluateExpression(expression) : null;

  if (!expression.trim()) {
    resultPreview.textContent = 'Ready for calculations';
    resultPreview.style.color = 'rgba(255, 255, 255, 0.7)';
    displayInfo.textContent = 'Use the keypad or keyboard shortcuts.';
  } else if (!justCalculated) {
    resultPreview.textContent = '';
    resultPreview.style.color = 'rgba(255, 255, 255, 0.7)';
    displayInfo.textContent = 'Ready for calculation';
  } else if (preview === null) {
    resultPreview.textContent = '';
    resultPreview.style.color = 'rgba(255, 255, 255, 0.7)';
    displayInfo.textContent = 'Ready for calculation';
  } else {
    resultPreview.textContent = preview;
    resultPreview.style.color = '#fff';
    displayInfo.textContent = 'Ready to calculate or continue typing.';
    triggerSuccessFeedback();
  }
}

function evaluateExpression(value) {
  const sanitized = value
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/(\d+(?:\.\d*)?)%/g, '($1/100)')
    .replace(/[^0-9+\-*/().% ]/g, '');

  if (!isExpressionComplete(value)) {
    return null;
  }

  if (/\/0+(?:\D|$)/.test(sanitized)) {
    return null;
  }

  try {
    const result = Function(`"use strict"; return (${sanitized})`)();
    if (!Number.isFinite(result)) return null;
    return formatResult(result);
  } catch {
    return null;
  }
}

function isExpressionComplete(expr) {
  const trimmed = expr.trim();
  return trimmed !== '' && !/[+\-×÷%]$/.test(trimmed);
}

function formatResult(value) {
  const rounded = Math.round(value * 1e10) / 1e10;
  return String(rounded).replace(/\.0+$|(?<=\.[0-9]*[1-9])0+$/g, '');
}

function appendValue(value) {
  if (expression.length >= 36) return;

  justCalculated = false;

  if (value === '.') {
    const lastSegment = expression.split(/[+\-×÷%]/).pop();
    if (lastSegment.includes('.')) return;
    if (lastSegment === '') expression += '0';
  }

  if (/[+\-×÷%]$/.test(expression) && /[+\-×÷%]/.test(value)) {
    expression = expression.slice(0, -1);
  }

  expression += value;
  updateDisplay();
}

function clearExpression() {
  expression = '';
  justCalculated = false;
  updateDisplay();
}

function deleteCharacter() {
  expression = expression.slice(0, -1);
  justCalculated = false;
  updateDisplay();
}

function applyPercent() {
  if (!expression) return;
  const match = expression.match(/(\d+(?:\.\d*)?)$/);
  if (!match) return;
  expression = expression.replace(/(\d+(?:\.\d*)?)$/, `${match[1]}%`);
  justCalculated = false;
  updateDisplay();
}

function calculateResult() {
  if (!isExpressionComplete(expression)) {
    return;
  }

  const preview = evaluateExpression(expression);
  if (preview === null) {
    return;
  }

  justCalculated = true;
  addHistoryEntry(expression || '0', preview);
  expression = preview;
  updateDisplay();
}


function addHistoryEntry(expressionText, resultText) {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const timestamp = now.toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  history.unshift({ expression: expressionText, result: resultText, time, timestamp });
  if (history.length > 12) history.pop();
  saveHistory();
}


function renderHistoryModal() {
  historyModalList.innerHTML = '';

  if (!history.length) {
    const placeholder = document.createElement('p');
    placeholder.className = 'history-empty';
    placeholder.textContent = 'No history saved yet.';
    historyModalList.appendChild(placeholder);
    return;
  }

  history.forEach((entry) => {
    const entryCard = document.createElement('div');
    entryCard.className = 'modal-entry';
    entryCard.innerHTML = `
      <span>${entry.timestamp}</span>
      <strong>${entry.expression} = ${entry.result}</strong>
      <small>${entry.time}</small>
    `;
    historyModalList.appendChild(entryCard);
  });
}

function openHistoryModal() {
  renderHistoryModal();
  historyModal.classList.remove('hidden');
}

function closeHistoryModal() {
  historyModal.classList.add('hidden');
}


function clearHistory() {
  history = [];
  saveHistory();
  renderHistoryModal();
}

function triggerSuccessFeedback() {
  resultPreview.classList.add('result-glow');
  setTimeout(() => resultPreview.classList.remove('result-glow'), 320);
}

function triggerErrorFeedback() {
  expressionDisplay.classList.add('shake');
  setTimeout(() => expressionDisplay.classList.remove('shake'), 280);
}

function saveHistory() {
  localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
}

function loadHistory() {
  try {
    const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function handleKeyboardInput(event) {
  const key = event.key;

  if (key === 'Enter' || key === '=') {
    event.preventDefault();
    calculateResult();
    return;
  }

  if (key === 'Backspace') {
    event.preventDefault();
    deleteCharacter();
    return;
  }

  if (key === 'Escape') {
    event.preventDefault();
    clearExpression();
    return;
  }

  if (/^[0-9]$/.test(key)) {
    appendValue(key);
    return;
  }

  if (key === '.') {
    appendValue('.');
    return;
  }

  if (key === '+' || key === '-') {
    appendValue(key);
    return;
  }

  if (key === '*' || key.toLowerCase() === 'x') {
    appendValue('×');
    return;
  }

  if (key === '/') {
    appendValue('÷');
    return;
  }

  if (key === '%') {
    appendValue('%');
    return;
  }
}

calculatorKeys.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const action = button.dataset.action;
  const value = button.dataset.value;

  if (action) {
    switch (action) {
      case 'clear':
        clearExpression();
        break;
      case 'delete':
        deleteCharacter();
        break;
      case 'calculate':
        calculateResult();
        break;
      case 'percent':
        applyPercent();
        break;
      default:
        break;
    }
    return;
  }

  if (value) appendValue(value);
});

historyToggleButton.addEventListener('click', openHistoryModal);
historyModalClose.addEventListener('click', closeHistoryModal);
historyModalClear.addEventListener('click', clearHistory);
historyModal.addEventListener('click', (event) => {
  if (event.target === historyModal) {
    closeHistoryModal();
  }
});
document.addEventListener('keydown', handleKeyboardInput);

initCalculator();
