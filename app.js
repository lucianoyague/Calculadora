/* =============================================
   app.js — Calculadora
   Practica: DOM, eventos, lógica, teclado
   ============================================= */

// ── Estado de la calculadora ──────────────────
const state = {
  current:     '0',    // número que se está escribiendo
  previous:    null,   // número anterior
  operator:    null,   // operador activo
  waitingNext: false,  // si el próximo número reemplaza al actual
  justCalc:    false,  // si acabamos de presionar =
};

// ── Referencias al DOM ────────────────────────
const displayValue      = document.getElementById('display');
const displayExpression = document.getElementById('expression');

// ── Actualizar pantalla ───────────────────────
function updateDisplay(value) {
  // Formatear número largo
  const num = parseFloat(value);
  let text = value;

  if (!isNaN(num) && value !== 'Error') {
    // Máximo 10 dígitos visibles
    if (Math.abs(num) >= 1e10 || (Math.abs(num) < 1e-6 && num !== 0)) {
      text = num.toExponential(4);
    } else {
      text = value;
    }
  }

  displayValue.textContent = text;
  displayValue.classList.toggle('error', value === 'Error');

  // Ajustar tamaño de fuente según longitud
  const len = text.length;
  displayValue.style.fontSize =
    len > 12 ? '1.4rem' :
    len > 9  ? '1.9rem' :
    len > 7  ? '2.3rem' : '2.8rem';
}

function animatePop() {
  displayValue.classList.remove('pop');
  void displayValue.offsetWidth; // reflow
  displayValue.classList.add('pop');
}

// ── Lógica ────────────────────────────────────
function calculate(a, op, b) {
  const numA = parseFloat(a);
  const numB = parseFloat(b);
  switch (op) {
    case '+': return numA + numB;
    case '−': return numA - numB;
    case '×': return numA * numB;
    case '÷': return numB === 0 ? 'Error' : numA / numB;
    default:  return numB;
  }
}

function formatResult(val) {
  if (val === 'Error') return 'Error';
  // Eliminar decimales innecesarios
  const str = parseFloat(val.toFixed(10)).toString();
  return str;
}

// ── Acciones ─────────────────────────────────
function handleNumber(value) {
  if (state.waitingNext || state.justCalc) {
    state.current    = value;
    state.waitingNext = false;
    state.justCalc   = false;
  } else {
    // Máximo 12 dígitos
    if (state.current.replace('-', '').replace('.', '').length >= 12) return;
    state.current = state.current === '0' ? value : state.current + value;
  }
  updateDisplay(state.current);
}

function handleDecimal() {
  if (state.waitingNext || state.justCalc) {
    state.current    = '0.';
    state.waitingNext = false;
    state.justCalc   = false;
  } else if (!state.current.includes('.')) {
    state.current += '.';
  }
  updateDisplay(state.current);
}

function handleOperator(op) {
  if (state.operator && !state.waitingNext && !state.justCalc) {
    // Calcular en cadena: 2 + 3 × ...
    const result = calculate(state.previous, state.operator, state.current);
    if (result === 'Error') {
      handleClear();
      updateDisplay('Error');
      displayExpression.textContent = 'Error';
      return;
    }
    state.previous = formatResult(result);
    updateDisplay(state.previous);
    animatePop();
  } else {
    state.previous = state.current;
  }

  state.operator    = op;
  state.waitingNext = true;
  state.justCalc    = false;

  // Mostrar expresión en pantalla chica
  displayExpression.textContent = `${state.previous} ${op}`;

  // Resaltar botón operador activo
  document.querySelectorAll('.btn-op').forEach(b => {
    b.classList.toggle('active', b.dataset.value === op);
  });
}

function handleEquals() {
  if (!state.operator || state.waitingNext) return;

  const expr = `${state.previous} ${state.operator} ${state.current}`;
  const result = calculate(state.previous, state.operator, state.current);

  displayExpression.textContent = `${expr} =`;

  if (result === 'Error') {
    updateDisplay('Error');
    state.current = '0';
  } else {
    const formatted = formatResult(result);
    state.current = formatted;
    updateDisplay(formatted);
    animatePop();
  }

  state.previous    = null;
  state.operator    = null;
  state.waitingNext = false;
  state.justCalc    = true;

  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
}

function handleClear() {
  state.current     = '0';
  state.previous    = null;
  state.operator    = null;
  state.waitingNext = false;
  state.justCalc    = false;
  updateDisplay('0');
  displayExpression.textContent = '\u00A0';
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
}

function handleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
  updateDisplay(state.current);
}

function handlePercent() {
  const num = parseFloat(state.current);
  if (isNaN(num)) return;
  state.current = formatResult(num / 100);
  updateDisplay(state.current);
}

// ── Despachar acciones desde botones ─────────
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const { action, value } = btn.dataset;
    switch (action) {
      case 'number':   handleNumber(value);   break;
      case 'decimal':  handleDecimal();        break;
      case 'operator': handleOperator(value);  break;
      case 'equals':   handleEquals();         break;
      case 'clear':    handleClear();          break;
      case 'sign':     handleSign();           break;
      case 'percent':  handlePercent();        break;
    }
  });
});

// ── Soporte de teclado ────────────────────────
const keyMap = {
  '0':'0','1':'1','2':'2','3':'3','4':'4',
  '5':'5','6':'6','7':'7','8':'8','9':'9',
  '+':'+', '-':'−', '*':'×', '/':'÷',
  'Enter':'=', '=':'=', 'Escape':'AC',
  'Backspace':'AC', '.':'.', ',':'.',
  '%':'%',
};

document.addEventListener('keydown', e => {
  const mapped = keyMap[e.key];
  if (!mapped) return;
  e.preventDefault();

  // Resaltar botón visualmente
  const btn = [...document.querySelectorAll('.btn')].find(b => {
    if (mapped === '=' && b.dataset.action === 'equals') return true;
    if (mapped === 'AC' && b.dataset.action === 'clear') return true;
    if (b.dataset.value === mapped) return true;
    if (mapped === '.' && b.dataset.action === 'decimal') return true;
    if (mapped === '%' && b.dataset.action === 'percent') return true;
    return false;
  });
  if (btn) {
    btn.classList.add('key-active');
    setTimeout(() => btn.classList.remove('key-active'), 120);
    btn.click();
  }
});

// ── Consola ───────────────────────────────────
console.log('%c🧮 Calculadora — Luciano Yague', 'color: #e8ff47; font-size: 14px;');
console.log('%cHecho con HTML · CSS · JavaScript vanilla', 'color: #555;');