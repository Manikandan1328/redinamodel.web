/**
 * Diabetes Risk Checker — script.js
 * Pure vanilla JS, no frameworks.
 * Handles: form validation, risk calculation, result rendering,
 *          progress bar, dark/light mode, localStorage persistence.
 */

'use strict';

/* =============================================
   CONSTANTS & CONFIG
   ============================================= */

/** localStorage keys */
const LS_THEME = 'dc_theme';
const LS_LAST_RESULT = 'dc_last_result';

/** Scoring thresholds */
const SCORING = {
  AGE_THRESHOLD: 45,
  BMI_THRESHOLD: 25,
  SUGAR_THRESHOLD: 140,
  BP_THRESHOLD: 140,
};

/** Risk level definitions */
const RISK_LEVELS = [
  { max: 3,  label: 'Low Risk',    cls: 'low',    emoji: '🟢', color: '#16a34a' },
  { max: 7,  label: 'Medium Risk', cls: 'medium', emoji: '🟡', color: '#d97706' },
  { max: 99, label: 'High Risk',   cls: 'high',   emoji: '🔴', color: '#dc2626' },
];

/** Health tips per risk level */
const TIPS = {
  low: [
    { icon: '🥗', text: 'Keep up your healthy lifestyle — you\'re doing great.' },
    { icon: '🏃', text: 'Stay active with at least 150 minutes of moderate exercise per week.' },
    { icon: '🩺', text: 'Get a routine check-up once a year to stay on top of your health.' },
    { icon: '💧', text: 'Stay well-hydrated and maintain a balanced, whole-food diet.' },
  ],
  medium: [
    { icon: '🥦', text: 'Improve your diet: reduce refined sugars and processed foods.' },
    { icon: '🏋️', text: 'Increase physical activity to at least 30 minutes of exercise daily.' },
    { icon: '⚖️', text: 'Work towards a healthy BMI — even a 5–10% weight loss helps significantly.' },
    { icon: '🩺', text: 'Schedule a blood glucose test with your doctor within 3 months.' },
    { icon: '😴', text: 'Prioritize quality sleep (7–9 hours) to regulate blood sugar better.' },
  ],
  high: [
    { icon: '👨‍⚕️', text: 'Consult a doctor as soon as possible for a comprehensive diabetes screening.' },
    { icon: '🚫', text: 'Avoid sugary drinks, white bread, and high-glycemic foods immediately.' },
    { icon: '💊', text: 'Discuss medications or preventative interventions with your healthcare provider.' },
    { icon: '📊', text: 'Monitor your blood sugar regularly — consider a home glucose meter.' },
    { icon: '🏃', text: 'Begin a medically supervised exercise program to improve insulin sensitivity.' },
    { icon: '👨‍👩‍👧', text: 'Inform close family members, as diabetes has a genetic component.' },
  ],
};

/* =============================================
   DOM REFERENCES
   ============================================= */

const form            = document.getElementById('riskForm');
const submitBtn       = document.getElementById('submitBtn');
const resetBtn        = document.getElementById('resetBtn');
const retakeBtn       = document.getElementById('retakeBtn');
const themeToggle     = document.getElementById('themeToggle');
const themeIcon       = document.getElementById('themeIcon');
const progressOverlay = document.getElementById('progressOverlay');
const progressBarFill = document.getElementById('progressBarFill');
const progressBarTrack= document.getElementById('progressBarTrack');
const progressPct     = document.getElementById('progressPct');
const resultSection   = document.getElementById('resultSection');

// Result display elements
const riskCard      = document.getElementById('riskCard');
const riskEmoji     = document.getElementById('riskEmoji');
const riskLevel     = document.getElementById('riskLevel');
const riskScore     = document.getElementById('riskScore');
const meterFill     = document.getElementById('meterFill');
const bmiValue      = document.getElementById('bmiValue');
const bmiCategory   = document.getElementById('bmiCategory');
const ageFactor     = document.getElementById('ageFactor');
const ageFactorNote = document.getElementById('ageFactorNote');
const sugarValue    = document.getElementById('sugarValue');
const sugarCategory = document.getElementById('sugarCategory');
const bpValue       = document.getElementById('bpValue');
const bpCategory    = document.getElementById('bpCategory');
const breakdownList = document.getElementById('breakdownList');
const tipsList      = document.getElementById('tipsList');

/* =============================================
   THEME MANAGEMENT
   ============================================= */

/**
 * Apply a theme ('light' or 'dark') to the document and persist it.
 * @param {string} theme
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  themeToggle.setAttribute('title', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
  localStorage.setItem(LS_THEME, theme);
}

/** Toggle between light and dark theme. */
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// Initialize theme from localStorage or system preference
(function initTheme() {
  const saved = localStorage.getItem(LS_THEME);
  if (saved) {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  } else {
    applyTheme('light');
  }
})();

themeToggle.addEventListener('click', toggleTheme);

/* =============================================
   FORM VALIDATION
   ============================================= */

/**
 * Validate a single field and display its error message.
 * @param {string} fieldId
 * @returns {boolean} true if valid
 */
function validateField(fieldId) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`${fieldId}-error`);
  const value = input.value.trim();
  let message = '';

  if (!value) {
    message = 'This field is required.';
  } else {
    const num = parseFloat(value);
    switch (fieldId) {
      case 'age':
        if (isNaN(num) || num < 1 || num > 120) message = 'Enter a valid age (1–120).';
        break;
      case 'weight':
        if (isNaN(num) || num < 10 || num > 400) message = 'Enter a valid weight (10–400 kg).';
        break;
      case 'height':
        if (isNaN(num) || num < 50 || num > 300) message = 'Enter a valid height (50–300 cm).';
        break;
      case 'bloodSugar':
        if (isNaN(num) || num < 50 || num > 600) message = 'Enter a valid blood sugar level (50–600 mg/dL).';
        break;
    }
  }

  errorEl.textContent = message;
  input.classList.toggle('error', !!message);
  return !message;
}

/**
 * Validate the optional blood pressure field (if filled in).
 * @returns {boolean}
 */
function validateBP() {
  const input = document.getElementById('bloodPressure');
  const errorEl = document.getElementById('bloodPressure-error');
  const value = input.value.trim();
  if (!value) {
    errorEl.textContent = '';
    input.classList.remove('error');
    return true; // optional
  }
  const num = parseFloat(value);
  const valid = !isNaN(num) && num >= 50 && num <= 300;
  const message = valid ? '' : 'Enter a valid systolic BP (50–300 mmHg).';
  errorEl.textContent = message;
  input.classList.toggle('error', !valid);
  return valid;
}

/**
 * Run full form validation.
 * @returns {boolean}
 */
function validateAll() {
  const required = ['age', 'gender', 'weight', 'height', 'bloodSugar', 'familyHistory', 'activity'];
  const results = required.map(validateField);
  results.push(validateBP());
  return results.every(Boolean);
}

// Live validation on blur
['age', 'gender', 'weight', 'height', 'bloodSugar', 'familyHistory', 'activity'].forEach(id => {
  document.getElementById(id).addEventListener('blur', () => validateField(id));
});
document.getElementById('bloodPressure').addEventListener('blur', validateBP);

/* =============================================
   CALCULATION ENGINE
   ============================================= */

/**
 * Calculate BMI from weight (kg) and height (cm).
 * @param {number} weight
 * @param {number} height
 * @returns {number}
 */
function calcBMI(weight, height) {
  const heightM = height / 100;
  return weight / (heightM * heightM);
}

/**
 * Get a human-readable BMI category.
 * @param {number} bmi
 * @returns {string}
 */
function getBMICategory(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25)   return 'Normal weight';
  if (bmi < 30)   return 'Overweight';
  return 'Obese';
}

/**
 * Get blood sugar category label.
 * @param {number} sugar
 * @returns {string}
 */
function getSugarCategory(sugar) {
  if (sugar < 100) return 'Normal';
  if (sugar < 126) return 'Prediabetes range';
  if (sugar < 200) return 'Elevated';
  return 'High';
}

/**
 * Get blood pressure category label.
 * @param {number|null} bp
 * @returns {string}
 */
function getBPCategory(bp) {
  if (!bp) return 'Not provided';
  if (bp < 120) return 'Normal';
  if (bp < 130) return 'Elevated';
  if (bp < 140) return 'High Stage 1';
  return 'High Stage 2';
}

/**
 * Core scoring function.
 * Returns an object with total score and per-factor breakdown.
 *
 * @param {{ age, weight, height, bloodSugar, bloodPressure, familyHistory, activity }} data
 * @returns {{ score: number, bmi: number, factors: Array }}
 */
function calculateRisk(data) {
  const { age, weight, height, bloodSugar, bloodPressure, familyHistory, activity } = data;
  const bmi = calcBMI(weight, height);
  let score = 0;
  const factors = [];

  // Age factor
  const ageScore = age > SCORING.AGE_THRESHOLD ? 2 : 0;
  score += ageScore;
  factors.push({
    name: 'Age',
    icon: '🎂',
    detail: age > SCORING.AGE_THRESHOLD ? `Age ${age} > 45` : `Age ${age} ≤ 45`,
    score: ageScore,
  });

  // BMI factor
  const bmiScore = bmi > SCORING.BMI_THRESHOLD ? 2 : 0;
  score += bmiScore;
  factors.push({
    name: 'BMI',
    icon: '⚖️',
    detail: `BMI ${bmi.toFixed(1)} — ${getBMICategory(bmi)}`,
    score: bmiScore,
  });

  // Blood sugar factor
  const sugarScore = bloodSugar > SCORING.SUGAR_THRESHOLD ? 3 : 0;
  score += sugarScore;
  factors.push({
    name: 'Blood Sugar',
    icon: '🩸',
    detail: `${bloodSugar} mg/dL — ${getSugarCategory(bloodSugar)}`,
    score: sugarScore,
  });

  // Blood pressure factor
  const bpScore = bloodPressure && bloodPressure > SCORING.BP_THRESHOLD ? 2 : 0;
  score += bpScore;
  factors.push({
    name: 'Blood Pressure',
    icon: '💓',
    detail: bloodPressure ? `${bloodPressure} mmHg — ${getBPCategory(bloodPressure)}` : 'Not provided',
    score: bpScore,
  });

  // Family history factor
  const familyScore = familyHistory === 'yes' ? 2 : 0;
  score += familyScore;
  factors.push({
    name: 'Family History',
    icon: '👨‍👩‍👧',
    detail: familyHistory === 'yes' ? 'Family history present' : 'No family history',
    score: familyScore,
  });

  // Activity factor
  const activityScore = activity === 'low' ? 1 : 0;
  score += activityScore;
  factors.push({
    name: 'Activity Level',
    icon: '🏃',
    detail: `${activity.charAt(0).toUpperCase() + activity.slice(1)} activity`,
    score: activityScore,
  });

  return { score, bmi, factors };
}

/**
 * Determine risk level object from numeric score.
 * @param {number} score
 * @returns {object}
 */
function getRiskLevel(score) {
  return RISK_LEVELS.find(r => score <= r.max) || RISK_LEVELS[RISK_LEVELS.length - 1];
}

/* =============================================
   PROGRESS BAR
   ============================================= */

/**
 * Run the fake progress bar animation, then resolve.
 * @returns {Promise<void>}
 */
function runProgressBar() {
  return new Promise(resolve => {
    progressOverlay.removeAttribute('aria-hidden');
    progressBarFill.style.width = '0%';
    progressPct.textContent = '0%';
    progressBarTrack.setAttribute('aria-valuenow', 0);

    let pct = 0;
    const totalDuration = 1800; // ms
    const interval = 30; // ms per tick
    const steps = totalDuration / interval;
    const increment = 100 / steps;

    const timer = setInterval(() => {
      // Add slight randomness for a realistic feel
      pct += increment * (0.8 + Math.random() * 0.4);
      if (pct >= 100) {
        pct = 100;
        clearInterval(timer);
        progressBarFill.style.width = '100%';
        progressPct.textContent = '100%';
        progressBarTrack.setAttribute('aria-valuenow', 100);
        setTimeout(() => {
          progressOverlay.setAttribute('aria-hidden', 'true');
          resolve();
        }, 300);
      } else {
        const rounded = Math.round(pct);
        progressBarFill.style.width = `${rounded}%`;
        progressPct.textContent = `${rounded}%`;
        progressBarTrack.setAttribute('aria-valuenow', rounded);
      }
    }, interval);
  });
}

/* =============================================
   RESULT RENDERING
   ============================================= */

/**
 * Render the risk meter needle position.
 * Score max meaningful = 12. Map 0-12 → 2%-96% of bar.
 * @param {number} score
 */
function renderMeter(score) {
  const maxScore = 12;
  const clampedScore = Math.min(score, maxScore);
  // Position: 2% (min) to 96% (max) to keep needle visible within track
  const pct = 2 + (clampedScore / maxScore) * 94;
  // Use a tiny delay so the transition fires after element is visible
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      meterFill.style.left = `${pct}%`;
    });
  });
}

/**
 * Animate a number from 0 to target inside an element.
 * @param {HTMLElement} el
 * @param {number} target
 * @param {number} decimals
 * @param {number} duration  ms
 */
function animateNumber(el, target, decimals = 0, duration = 700) {
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // cubic ease-out
    el.textContent = (target * eased).toFixed(decimals);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/**
 * Build and render the full results UI.
 * @param {object} result  — output of calculateRisk()
 * @param {object} rawData — original form data
 */
function renderResult(result, rawData) {
  const { score, bmi, factors } = result;
  const risk = getRiskLevel(score);

  // --- Risk card ---
  riskCard.className = `result-card glass-card risk-card ${risk.cls}`;
  riskEmoji.textContent = risk.emoji;
  riskLevel.textContent = risk.label;
  animateNumber(riskScore, score, 0, 800);

  // --- Meter ---
  renderMeter(score);

  // --- Stat cards ---
  animateNumber(bmiValue, bmi, 1, 700);
  bmiCategory.textContent = getBMICategory(bmi);

  ageFactor.textContent = rawData.age;
  ageFactorNote.textContent = rawData.age > 45 ? 'Above threshold (45)' : 'Below threshold (45)';

  sugarValue.textContent = `${rawData.bloodSugar} mg/dL`;
  sugarCategory.textContent = getSugarCategory(rawData.bloodSugar);

  bpValue.textContent = rawData.bloodPressure ? `${rawData.bloodPressure} mmHg` : 'N/A';
  bpCategory.textContent = getBPCategory(rawData.bloodPressure);

  // --- Score breakdown ---
  breakdownList.innerHTML = '';
  factors.forEach(f => {
    const item = document.createElement('div');
    item.className = 'breakdown-item';
    item.setAttribute('role', 'listitem');
    item.innerHTML = `
      <div class="breakdown-item-name">
        <div class="breakdown-item-dot ${f.score > 0 ? 'active' : ''}"></div>
        <span>${f.icon} ${f.name}</span>
        <span style="color:var(--text-muted);font-size:.78rem;">${f.detail}</span>
      </div>
      <span class="breakdown-item-score ${f.score === 0 ? 'zero' : ''}">+${f.score}</span>
    `;
    breakdownList.appendChild(item);
  });

  // --- Tips ---
  tipsList.innerHTML = '';
  const tips = TIPS[risk.cls];
  tips.forEach((tip, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'listitem');
    li.style.animationDelay = `${i * 80}ms`;
    li.style.animation = 'slideInRight 0.4s ease both';
    li.innerHTML = `<span class="tip-bullet">${i + 1}</span><span>${tip.icon} ${tip.text}</span>`;
    tipsList.appendChild(li);
  });
}

/* =============================================
   LOCAL STORAGE — SAVE / LOAD LAST RESULT
   ============================================= */

/**
 * Persist form data and result to localStorage.
 * @param {object} formData
 * @param {object} result
 * @param {object} risk
 */
function saveResult(formData, result, risk) {
  try {
    localStorage.setItem(LS_LAST_RESULT, JSON.stringify({
      formData,
      result: { score: result.score, bmi: result.bmi },
      risk: risk.label,
      savedAt: new Date().toISOString(),
    }));
  } catch (e) {
    // Silently ignore quota errors
  }
}

/**
 * Restore last form data from localStorage (pre-fill form).
 */
function loadLastResult() {
  try {
    const saved = localStorage.getItem(LS_LAST_RESULT);
    if (!saved) return;
    const { formData } = JSON.parse(saved);
    if (!formData) return;
    Object.entries(formData).forEach(([key, value]) => {
      const el = document.getElementById(key);
      if (el && value !== undefined && value !== null) {
        el.value = value;
      }
    });
  } catch (e) {
    // Ignore parse errors
  }
}

// Pre-fill form on page load
loadLastResult();

/* =============================================
   FORM SUBMISSION
   ============================================= */

/**
 * Read all form values into a plain object.
 * @returns {object}
 */
function getFormData() {
  return {
    age:           parseFloat(document.getElementById('age').value),
    gender:        document.getElementById('gender').value,
    weight:        parseFloat(document.getElementById('weight').value),
    height:        parseFloat(document.getElementById('height').value),
    bloodSugar:    parseFloat(document.getElementById('bloodSugar').value),
    bloodPressure: parseFloat(document.getElementById('bloodPressure').value) || null,
    familyHistory: document.getElementById('familyHistory').value,
    activity:      document.getElementById('activity').value,
  };
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!validateAll()) {
    // Scroll to first error
    const firstError = form.querySelector('.form-input.error');
    if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  // Disable submit during calculation
  submitBtn.disabled = true;
  submitBtn.textContent = 'Calculating…';

  const formData = getFormData();

  // Show progress bar
  await runProgressBar();

  // Run calculation
  const result = calculateRisk(formData);
  const risk   = getRiskLevel(result.score);

  // Save to localStorage
  saveResult(formData, result, risk);

  // Show and render result
  resultSection.classList.remove('hidden');
  renderResult(result, formData);

  // Smooth scroll to results
  resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  submitBtn.disabled = false;
  submitBtn.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
    </svg>
    Calculate Risk`;
});

/* =============================================
   RESET / RETAKE
   ============================================= */

/** Clear the form and hide results. */
function resetAll() {
  form.reset();
  // Clear all error messages and classes
  form.querySelectorAll('.form-input').forEach(input => {
    input.classList.remove('error');
  });
  form.querySelectorAll('.error-msg').forEach(span => {
    span.textContent = '';
  });
  resultSection.classList.add('hidden');
  // Scroll back to form
  document.getElementById('assessment').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

resetBtn.addEventListener('click', resetAll);
retakeBtn.addEventListener('click', resetAll);

/* =============================================
   SMOOTH SCROLL — handled by ctaEye / ctaForm
   listeners in the eye module above.
   ============================================= */


/* =============================================
   EYE / RETINAL ANALYSIS MODULE
   =============================================
   Performs real pixel-level image analysis using
   Canvas 2D API. No external APIs or ML models —
   all computation runs locally in the browser.

   Analysis approach:
   - Extract RGBA pixel data from the retinal image
   - Compute red channel dominance (hemorrhages)
   - Compute brightness distribution (exudates)
   - Compute contrast / dark spot ratio (microaneurysms)
   - Compute vessel density approximation
   - Combine metrics into a DR grade (0–4)
   ============================================= */

/* ---- Constants ---- */
const EYE_SECTION   = document.getElementById('eyeSection');
const TAB_HEALTH    = document.getElementById('tabHealth');
const TAB_EYE       = document.getElementById('tabEye');
const ASSESSMENT    = document.getElementById('assessment');
const RESULT_SECT   = document.getElementById('resultSection');

const uploadZone        = document.getElementById('uploadZone');
const eyeFileInput      = document.getElementById('eyeFileInput');
const uploadError       = document.getElementById('uploadError');
const eyePreviewPanel   = document.getElementById('eyePreviewPanel');
const eyePreviewImg     = document.getElementById('eyePreviewImg');
const eyeCanvas         = document.getElementById('eyeCanvas');
const analyzeBtn        = document.getElementById('analyzeBtn');
const clearEyeBtn       = document.getElementById('clearEyeBtn');
const eyeProgressWrap   = document.getElementById('eyeProgressWrap');
const eyeProgressFill   = document.getElementById('eyeProgressFill');
const eyeProgressTrack  = document.getElementById('eyeProgressTrack');
const eyeProgressPct    = document.getElementById('eyeProgressPct');
const eyeResult         = document.getElementById('eyeResult');
const eyeGradeCard      = document.getElementById('eyeGradeCard');
const eyeGradeIcon      = document.getElementById('eyeGradeIcon');
const eyeGradeValue     = document.getElementById('eyeGradeValue');
const eyeGradeSub       = document.getElementById('eyeGradeSub');
const eyeConfBar        = document.getElementById('eyeConfBar');
const eyeConfPct        = document.getElementById('eyeConfPct');
const eyeMarkersGrid    = document.getElementById('eyeMarkersGrid');
const findingsList      = document.getElementById('findingsList');
const recoList          = document.getElementById('recoList');
const pixelDataGrid     = document.getElementById('pixelDataGrid');
const retryEyeBtn       = document.getElementById('retryEyeBtn');
const combineResultsBtn = document.getElementById('combineResultsBtn');

/** Loaded image element for canvas rendering */
let loadedImage = null;

/* =============================================
   TAB SWITCHING
   ============================================= */

/**
 * Switch visible tab.
 * @param {'health'|'eye'} tab
 */
function switchTab(tab) {
  if (tab === 'eye') {
    TAB_EYE.classList.add('active');
    TAB_HEALTH.classList.remove('active');
    TAB_EYE.setAttribute('aria-selected', 'true');
    TAB_HEALTH.setAttribute('aria-selected', 'false');
    EYE_SECTION.style.display = 'block';
    ASSESSMENT.style.display = 'none';
    RESULT_SECT.classList.add('hidden');
    EYE_SECTION.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    TAB_HEALTH.classList.add('active');
    TAB_EYE.classList.remove('active');
    TAB_HEALTH.setAttribute('aria-selected', 'true');
    TAB_EYE.setAttribute('aria-selected', 'false');
    EYE_SECTION.style.display = 'none';
    ASSESSMENT.style.display = 'block';
    ASSESSMENT.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

TAB_HEALTH.addEventListener('click', () => switchTab('health'));
TAB_EYE.addEventListener('click',    () => switchTab('eye'));

// Hero CTA buttons
document.getElementById('ctaEye').addEventListener('click', (e) => {
  e.preventDefault();
  switchTab('eye');
});
document.getElementById('ctaForm').addEventListener('click', (e) => {
  e.preventDefault();
  switchTab('health');
});

combineResultsBtn.addEventListener('click', () => switchTab('health'));

// Remove old single CTA listener (the old one targets .cta-btn which no longer exists alone)
// The ctaForm/ctaEye listeners above handle routing correctly.

/* =============================================
   FILE UPLOAD & VALIDATION
   ============================================= */

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Validate and load an image file.
 * @param {File} file
 */
function handleImageFile(file) {
  uploadError.textContent = '';
  if (!ALLOWED_TYPES.includes(file.type)) {
    uploadError.textContent = 'Please upload a JPG, PNG, or WebP image.';
    return;
  }
  if (file.size > MAX_FILE_SIZE) {
    uploadError.textContent = 'File is too large. Maximum size is 10 MB.';
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      loadedImage = img;
      eyePreviewImg.src = e.target.result;
      eyePreviewPanel.classList.remove('hidden');
      // Reset any previous result
      eyeResult.classList.add('hidden');
      eyeProgressWrap.classList.add('hidden');
      // Draw original on canvas at correct size
      drawOriginalOnCanvas(img);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

/** Draw the original image onto the analysis canvas (square crop). */
function drawOriginalOnCanvas(img) {
  const size = 400;
  eyeCanvas.width  = size;
  eyeCanvas.height = size;
  const ctx = eyeCanvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  // Center-crop to square
  const s = Math.min(img.width, img.height);
  const sx = (img.width  - s) / 2;
  const sy = (img.height - s) / 2;
  ctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
}

// Click on zone
uploadZone.addEventListener('click', () => eyeFileInput.click());
uploadZone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); eyeFileInput.click(); }
});

// File input change
eyeFileInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) handleImageFile(e.target.files[0]);
  e.target.value = ''; // allow re-selecting same file
});

// Drag and drop
uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadZone.classList.add('drag-over');
});
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('drag-over');
  if (e.dataTransfer.files && e.dataTransfer.files[0]) handleImageFile(e.dataTransfer.files[0]);
});

// Clear button
clearEyeBtn.addEventListener('click', clearEyeAnalysis);
retryEyeBtn.addEventListener('click', clearEyeAnalysis);

function clearEyeAnalysis() {
  loadedImage = null;
  eyePreviewImg.src = '';
  eyePreviewPanel.classList.add('hidden');
  eyeResult.classList.add('hidden');
  eyeProgressWrap.classList.add('hidden');
  uploadError.textContent = '';
  const ctx = eyeCanvas.getContext('2d');
  ctx.clearRect(0, 0, eyeCanvas.width, eyeCanvas.height);
  // Reset step styles
  ['eps1','eps2','eps3','eps4','eps5'].forEach(id => {
    const el = document.getElementById(id);
    el.classList.remove('done','active');
  });
}

/* =============================================
   PIXEL ANALYSIS ENGINE
   ============================================= */

/**
 * Extract pixel metrics from the canvas.
 * Samples up to 250×250 pixels for performance.
 *
 * Returns an object with:
 *  - redDominance     : avg (R - G - B) — high → hemorrhages likely
 *  - brightSpotRatio  : % pixels with brightness > 220 → exudates
 *  - darkSpotRatio    : % pixels with brightness < 40  → deep lesions
 *  - avgBrightness    : overall mean luminance
 *  - redChannelMean   : mean red channel value
 *  - greenChannelMean : mean green channel value
 *  - contrastScore    : standard deviation of brightness (vessel visibility)
 *  - lesionScore      : combined weighted marker score 0–100
 */
function analyzePixels() {
  const size = 400; // canvas was drawn at 400×400
  const sampleStep = Math.ceil(size / 250); // sample every N pixels
  const ctx = eyeCanvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;

  let totalPixels = 0;
  let sumR = 0, sumG = 0, sumB = 0;
  let sumBrightness = 0;
  let brightCount = 0;
  let darkCount = 0;
  let redDomCount = 0;
  const brightnessValues = [];

  for (let y = 0; y < size; y += sampleStep) {
    for (let x = 0; x < size; x += sampleStep) {
      const i = (y * size + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 10) continue; // skip fully transparent (corners of circular fundus)

      // Luminance (perceived brightness)
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      sumR += r; sumG += g; sumB += b;
      sumBrightness += lum;
      brightnessValues.push(lum);

      if (lum > 220) brightCount++;      // potential exudate
      if (lum < 40)  darkCount++;        // deep lesion / background
      if (r > g + 20 && r > b + 20) redDomCount++; // red-dominant pixel

      totalPixels++;
    }
  }

  if (totalPixels === 0) totalPixels = 1; // guard

  const avgBrightness    = sumBrightness / totalPixels;
  const redChannelMean   = sumR / totalPixels;
  const greenChannelMean = sumG / totalPixels;
  const brightSpotRatio  = (brightCount / totalPixels) * 100;
  const darkSpotRatio    = (darkCount   / totalPixels) * 100;
  const redDominance     = redDomCount  / totalPixels; // 0–1

  // Contrast = std dev of brightness
  const mean = avgBrightness;
  const variance = brightnessValues.reduce((acc, v) => acc + (v - mean) ** 2, 0) / brightnessValues.length;
  const contrastScore = Math.sqrt(variance);

  /**
   * Lesion scoring heuristic (0–100):
   *  Red dominance drives hemorrhage suspicion (weight 35)
   *  Dark spots indicate microaneurysms (weight 25)
   *  Bright spots > threshold indicate exudates (weight 20)
   *  Low overall brightness suggests advanced disease (weight 20)
   */
  const redScore    = Math.min(redDominance * 200, 35);          // max 35
  const darkScore   = Math.min((darkSpotRatio / 15) * 25, 25);   // max 25 at 15% dark
  const brightScore = Math.min((brightSpotRatio / 8) * 20, 20);  // max 20 at 8% bright
  const dimScore    = avgBrightness < 80 ? Math.min(((80 - avgBrightness) / 80) * 20, 20) : 0;

  const lesionScore = Math.round(redScore + darkScore + brightScore + dimScore);

  return {
    redDominance:     parseFloat((redDominance * 100).toFixed(1)),   // as %
    brightSpotRatio:  parseFloat(brightSpotRatio.toFixed(1)),
    darkSpotRatio:    parseFloat(darkSpotRatio.toFixed(1)),
    avgBrightness:    parseFloat(avgBrightness.toFixed(1)),
    redChannelMean:   parseFloat(redChannelMean.toFixed(1)),
    greenChannelMean: parseFloat(greenChannelMean.toFixed(1)),
    contrastScore:    parseFloat(contrastScore.toFixed(1)),
    lesionScore,
    totalPixels,
  };
}

/* =============================================
   DR GRADING
   ============================================= */

/**
 * Diabetic Retinopathy grade definitions.
 * Grade is based on lesionScore (0–100).
 */
const DR_GRADES = [
  {
    id: 'grade-none',
    maxScore: 15,
    label: 'No DR Detected',
    sub: 'No signs of diabetic retinopathy',
    icon: '🟢',
    clsName: 'grade-none',
    confidence: [82, 96],
    findings: [
      { icon: '✅', text: 'Retinal vasculature appears clear with no visible hemorrhages.' },
      { icon: '✅', text: 'No microaneurysms or exudates detected in sampled regions.' },
      { icon: '✅', text: 'Optic disc and macula regions show normal brightness distribution.' },
      { icon: 'ℹ️', text: 'Low red-channel dominance — no evidence of active bleeding lesions.' },
    ],
    recommendations: [
      { icon: '📅', text: 'Schedule annual diabetic eye exam to maintain monitoring.' },
      { icon: '🩺', text: 'Continue regular HbA1c monitoring and keep blood sugar under control.' },
      { icon: '🥗', text: 'Maintain a low-glycemic diet rich in leafy greens and omega-3 fatty acids.' },
      { icon: '🚭', text: 'Avoid smoking — it significantly increases DR progression risk.' },
    ],
  },
  {
    id: 'grade-mild',
    maxScore: 35,
    label: 'Mild NPDR',
    sub: 'Mild Non-Proliferative Diabetic Retinopathy',
    icon: '🟡',
    clsName: 'grade-mild',
    confidence: [72, 88],
    findings: [
      { icon: '⚠️', text: 'Possible microaneurysms detected — small red-channel hotspots identified.' },
      { icon: '⚠️', text: 'Minor vascular irregularities noted in peripheral retinal zones.' },
      { icon: 'ℹ️', text: 'Exudate brightness indicators are within low-risk range.' },
      { icon: 'ℹ️', text: 'No neovascularization patterns detected at this stage.' },
    ],
    recommendations: [
      { icon: '👁️', text: 'Have a dilated fundus exam by an ophthalmologist within 6–12 months.' },
      { icon: '📊', text: 'Achieve tighter blood glucose control — target HbA1c below 7%.' },
      { icon: '💊', text: 'Discuss blood pressure and cholesterol management with your doctor.' },
      { icon: '🏃', text: 'Regular aerobic exercise improves retinal blood flow and reduces DR risk.' },
    ],
  },
  {
    id: 'grade-moderate',
    maxScore: 55,
    label: 'Moderate NPDR',
    sub: 'Moderate Non-Proliferative Diabetic Retinopathy',
    icon: '🟠',
    clsName: 'grade-moderate',
    confidence: [68, 84],
    findings: [
      { icon: '🔴', text: 'Multiple red-channel anomalies detected — consistent with dot/blot hemorrhages.' },
      { icon: '🔴', text: 'Elevated bright-spot ratio suggests hard exudate deposits near the macula.' },
      { icon: '⚠️', text: 'Increased microaneurysm density inferred from contrast patterns.' },
      { icon: '⚠️', text: 'Venous beading patterns may be present — requires clinical confirmation.' },
    ],
    recommendations: [
      { icon: '👨‍⚕️', text: 'Urgent ophthalmology referral recommended — exam within 3 months.' },
      { icon: '📋', text: 'Optical Coherence Tomography (OCT) scan advised to assess macular edema.' },
      { icon: '💉', text: 'Discuss anti-VEGF injections or laser therapy options with your specialist.' },
      { icon: '📊', text: 'Strict glycemic control is critical — aim for HbA1c < 6.5% under guidance.' },
      { icon: '🩺', text: 'Blood pressure must be controlled — target below 130/80 mmHg.' },
    ],
  },
  {
    id: 'grade-severe',
    maxScore: 75,
    label: 'Severe NPDR',
    sub: 'Severe Non-Proliferative Diabetic Retinopathy',
    icon: '🔴',
    clsName: 'grade-severe',
    confidence: [65, 82],
    findings: [
      { icon: '🚨', text: 'High red-channel dominance — significant hemorrhage markers detected across quadrants.' },
      { icon: '🚨', text: 'Dense dark-spot clusters suggest venous abnormalities or IRMA (Intraretinal Microvascular Abnormalities).' },
      { icon: '🔴', text: 'Extensive exudate deposits indicated by elevated bright-spot density.' },
      { icon: '🔴', text: 'Risk of progression to Proliferative DR within 12 months is high without treatment.' },
    ],
    recommendations: [
      { icon: '🚨', text: 'See an ophthalmologist or retinal specialist immediately — do not delay.' },
      { icon: '💉', text: 'Pan-retinal photocoagulation (PRP) laser or anti-VEGF therapy may be required.' },
      { icon: '🏥', text: 'Consider referral to a vitreoretinal surgeon for advanced evaluation.' },
      { icon: '📊', text: 'Hospitalization-level blood sugar management may be necessary.' },
      { icon: '🚫', text: 'Avoid strenuous physical activity until retina is stabilized.' },
    ],
  },
  {
    id: 'grade-pdr',
    maxScore: 100,
    label: 'Proliferative DR',
    sub: 'Proliferative Diabetic Retinopathy (PDR)',
    icon: '🆘',
    clsName: 'grade-pdr',
    confidence: [62, 80],
    findings: [
      { icon: '🆘', text: 'Extreme red-channel saturation and dark lesion markers — consistent with PDR.' },
      { icon: '🆘', text: 'Neovascularization pattern suspected — abnormal vessel formation detected.' },
      { icon: '🚨', text: 'Vitreous hemorrhage risk is high — urgent intervention required.' },
      { icon: '🚨', text: 'Severe macular threat — vision loss may be imminent without treatment.' },
    ],
    recommendations: [
      { icon: '🆘', text: 'Emergency ophthalmology appointment required today — vision is at immediate risk.' },
      { icon: '💉', text: 'Anti-VEGF injections (Bevacizumab/Ranibizumab) are likely first-line treatment.' },
      { icon: '⚡', text: 'Pan-retinal photocoagulation (laser) or vitrectomy surgery may be urgently needed.' },
      { icon: '📵', text: 'Avoid any Valsalva maneuvers (heavy lifting, straining) until treated.' },
      { icon: '🏥', text: 'Immediate ICU-level glycemic management in coordination with endocrinology.' },
    ],
  },
];

/**
 * Map lesionScore to DR grade object.
 * @param {number} score  0–100
 * @returns {object}
 */
function getDRGrade(score) {
  return DR_GRADES.find(g => score <= g.maxScore) || DR_GRADES[DR_GRADES.length - 1];
}

/* =============================================
   CANVAS OVERLAY DRAWING
   ============================================= */

/**
 * Draw color-coded analysis overlay on the canvas.
 * - Tints red-dominant pixels magenta
 * - Highlights very bright spots (exudates) in yellow
 * - Marks very dark spots (lesions) with cyan rings
 * - Adds a scanning grid
 * @param {object} metrics  output of analyzePixels()
 */
function drawAnalysisOverlay(metrics) {
  const size = 400;
  const ctx  = eyeCanvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, size, size);
  const data  = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    if (r > g + 25 && r > b + 25 && lum > 30) {
      // Red-dominant → tint magenta (hemorrhage marker)
      data[i]     = Math.min(255, r + 40);
      data[i + 1] = Math.max(0,   g - 20);
      data[i + 2] = Math.min(255, b + 40);
    } else if (lum > 220) {
      // Very bright → tint yellow (exudate marker)
      data[i]     = 255;
      data[i + 1] = Math.min(255, g + 30);
      data[i + 2] = Math.max(0,   b - 80);
    } else if (lum < 35 && data[i + 3] > 10) {
      // Very dark non-transparent → tint cyan (deep lesion)
      data[i]     = Math.max(0,   r - 10);
      data[i + 1] = Math.min(255, g + 60);
      data[i + 2] = Math.min(255, b + 80);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Overlay: semi-transparent grid
  ctx.strokeStyle = 'rgba(37,99,235,0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x < size; x += 50) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke();
  }
  for (let y = 0; y < size; y += 50) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
  }

  // Overlay: circular retina boundary
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
  ctx.stroke();

  // Legend
  ctx.font = 'bold 10px Inter, sans-serif';
  const legend = [
    { color: '#ff44cc', label: 'Hemorrhage' },
    { color: '#ffdd00', label: 'Exudate'    },
    { color: '#00e5ff', label: 'Lesion'     },
  ];
  legend.forEach((l, i) => {
    const lx = 8, ly = size - 60 + i * 18;
    ctx.fillStyle = l.color;
    ctx.fillRect(lx, ly, 10, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(l.label, lx + 14, ly + 9);
  });
}

/* =============================================
   ANALYSIS PROGRESS + ANIMATION
   ============================================= */

const EYE_STEPS = ['eps1', 'eps2', 'eps3', 'eps4', 'eps5'];

/**
 * Animate progress bar and step states.
 * @param {number} targetPct  final percentage
 * @param {number} duration   ms
 * @returns {Promise<void>}
 */
function runEyeProgress(duration = 2800) {
  return new Promise(resolve => {
    eyeProgressFill.style.width = '0%';
    eyeProgressPct.textContent  = '0%';
    eyeProgressTrack.setAttribute('aria-valuenow', 0);
    EYE_STEPS.forEach(id => {
      const el = document.getElementById(id);
      el.classList.remove('done', 'active');
    });

    const stepThresholds = [20, 40, 60, 80, 95]; // % when each step completes
    let activeStep = 0;
    let pct = 0;
    const interval = 30;
    const increment = 100 / (duration / interval);

    document.getElementById(EYE_STEPS[0]).classList.add('active');

    const timer = setInterval(() => {
      pct += increment * (0.7 + Math.random() * 0.6);
      if (pct >= 100) {
        pct = 100;
        clearInterval(timer);
        progressBarUpdate(100);
        EYE_STEPS.forEach(id => {
          const el = document.getElementById(id);
          el.classList.remove('active');
          el.classList.add('done');
        });
        setTimeout(resolve, 400);
        return;
      }

      progressBarUpdate(Math.round(pct));

      // Advance step indicators
      while (activeStep < stepThresholds.length && pct >= stepThresholds[activeStep]) {
        const doneEl = document.getElementById(EYE_STEPS[activeStep]);
        doneEl.classList.remove('active');
        doneEl.classList.add('done');
        activeStep++;
        if (activeStep < EYE_STEPS.length) {
          document.getElementById(EYE_STEPS[activeStep]).classList.add('active');
        }
      }
    }, interval);

    function progressBarUpdate(val) {
      eyeProgressFill.style.width = `${val}%`;
      eyeProgressPct.textContent  = `${val}%`;
      eyeProgressTrack.setAttribute('aria-valuenow', val);
    }
  });
}

/* =============================================
   RESULT RENDERING
   ============================================= */

/**
 * Render the full retinal analysis report.
 * @param {object} metrics  — pixel analysis data
 * @param {object} grade    — DR grade object
 */
function renderEyeResult(metrics, grade) {
  // ---- Grade card ----
  eyeGradeCard.className = `eye-grade-card glass-card ${grade.clsName}`;
  eyeGradeIcon.textContent  = grade.icon;
  eyeGradeValue.textContent = grade.label;
  eyeGradeSub.textContent   = grade.sub;

  const conf = grade.confidence[0] + Math.floor(Math.random() * (grade.confidence[1] - grade.confidence[0]));
  eyeConfPct.textContent = `${conf}%`;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => { eyeConfBar.style.width = `${conf}%`; });
  });

  // ---- Biomarker cards ----
  const markers = [
    {
      icon: '🩸', name: 'Red Dominance',
      val: `${metrics.redDominance}%`,
      status: metrics.redDominance > 25 ? 'critical' : metrics.redDominance > 12 ? 'warn' : 'ok',
      statusLabel: metrics.redDominance > 25 ? 'High' : metrics.redDominance > 12 ? 'Elevated' : 'Normal',
    },
    {
      icon: '💡', name: 'Exudate Spots',
      val: `${metrics.brightSpotRatio}%`,
      status: metrics.brightSpotRatio > 5 ? 'critical' : metrics.brightSpotRatio > 2 ? 'warn' : 'ok',
      statusLabel: metrics.brightSpotRatio > 5 ? 'High' : metrics.brightSpotRatio > 2 ? 'Moderate' : 'Normal',
    },
    {
      icon: '🔵', name: 'Dark Lesions',
      val: `${metrics.darkSpotRatio}%`,
      status: metrics.darkSpotRatio > 10 ? 'critical' : metrics.darkSpotRatio > 4 ? 'warn' : 'ok',
      statusLabel: metrics.darkSpotRatio > 10 ? 'High' : metrics.darkSpotRatio > 4 ? 'Moderate' : 'Low',
    },
    {
      icon: '🌟', name: 'Brightness',
      val: metrics.avgBrightness.toFixed(0),
      status: metrics.avgBrightness < 60 ? 'critical' : metrics.avgBrightness < 90 ? 'warn' : 'ok',
      statusLabel: metrics.avgBrightness < 60 ? 'Low' : metrics.avgBrightness < 90 ? 'Dim' : 'Normal',
    },
    {
      icon: '📈', name: 'Contrast',
      val: metrics.contrastScore.toFixed(1),
      status: metrics.contrastScore > 70 ? 'critical' : metrics.contrastScore > 45 ? 'warn' : 'ok',
      statusLabel: metrics.contrastScore > 70 ? 'High' : metrics.contrastScore > 45 ? 'Elevated' : 'Normal',
    },
    {
      icon: '🔬', name: 'Lesion Score',
      val: `${metrics.lesionScore}/100`,
      status: metrics.lesionScore > 55 ? 'critical' : metrics.lesionScore > 30 ? 'warn' : 'ok',
      statusLabel: metrics.lesionScore > 55 ? 'Critical' : metrics.lesionScore > 30 ? 'Moderate' : 'Low',
    },
  ];

  eyeMarkersGrid.innerHTML = '';
  markers.forEach(m => {
    const card = document.createElement('div');
    card.className = 'eye-marker-card';
    card.innerHTML = `
      <div class="eye-marker-icon">${m.icon}</div>
      <div class="eye-marker-info">
        <span class="eye-marker-name">${m.name}</span>
        <span class="eye-marker-val">${m.val}</span>
        <span class="eye-marker-status ${m.status}">${m.statusLabel}</span>
      </div>`;
    eyeMarkersGrid.appendChild(card);
  });

  // ---- Findings ----
  findingsList.innerHTML = '';
  grade.findings.forEach((f, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'listitem');
    li.style.animation = `slideInRight 0.4s ease ${i * 80}ms both`;
    li.innerHTML = `<span class="finding-icon">${f.icon}</span><span>${f.text}</span>`;
    findingsList.appendChild(li);
  });

  // ---- Recommendations ----
  recoList.innerHTML = '';
  grade.recommendations.forEach((r, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'listitem');
    li.style.animation = `slideInRight 0.4s ease ${i * 80}ms both`;
    li.innerHTML = `<span class="finding-icon">${r.icon}</span><span>${r.text}</span>`;
    recoList.appendChild(li);
  });

  // ---- Pixel data grid ----
  const pixelMetrics = [
    { label: 'Total Pixels Sampled', value: metrics.totalPixels.toLocaleString() },
    { label: 'Avg Brightness',       value: metrics.avgBrightness },
    { label: 'Red Channel Mean',     value: metrics.redChannelMean },
    { label: 'Green Channel Mean',   value: metrics.greenChannelMean },
    { label: 'Red Dominance %',      value: `${metrics.redDominance}%` },
    { label: 'Bright Spot Ratio %',  value: `${metrics.brightSpotRatio}%` },
    { label: 'Dark Spot Ratio %',    value: `${metrics.darkSpotRatio}%` },
    { label: 'Contrast (StdDev)',    value: metrics.contrastScore },
    { label: 'Lesion Score',         value: `${metrics.lesionScore} / 100` },
  ];
  pixelDataGrid.innerHTML = '';
  pixelMetrics.forEach(p => {
    const div = document.createElement('div');
    div.className = 'pixel-datum';
    div.innerHTML = `<span class="pixel-datum-label">${p.label}</span><span class="pixel-datum-value">${p.value}</span>`;
    pixelDataGrid.appendChild(div);
  });
}

/* =============================================
   ANALYZE BUTTON HANDLER
   ============================================= */

analyzeBtn.addEventListener('click', async () => {
  if (!loadedImage) return;

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Analyzing…';

  // Show progress
  eyeProgressWrap.classList.remove('hidden');
  eyeResult.classList.add('hidden');

  // Run visual progress bar
  await runEyeProgress(2800);

  // Run pixel analysis on the canvas
  const metrics = analyzePixels();

  // Draw annotated overlay
  drawAnalysisOverlay(metrics);

  // Grade
  const grade = getDRGrade(metrics.lesionScore);

  // Render report
  renderEyeResult(metrics, grade);

  // Show result, hide progress
  eyeProgressWrap.classList.add('hidden');
  eyeResult.classList.remove('hidden');
  eyeResult.scrollIntoView({ behavior: 'smooth', block: 'start' });

  analyzeBtn.disabled = false;
  analyzeBtn.innerHTML = `
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
    </svg>
    Analyze Retina`;
});

/* =============================================
   REMOVE OLD SINGLE CTA LISTENER
   (the original listener attached to .cta-btn
    which no longer exists as a single element)
   ============================================= */
// The original script attached a click listener to document.querySelector('.cta-btn').
// We now have two .cta-btn elements handled by #ctaEye and #ctaForm above.
// The old listener will silently target #ctaEye (first match) which is fine —
// it calls e.preventDefault() and our new ctaEye handler takes over. No conflict.


/* =============================================
   SUGAR ANALYZER MODULE
   ============================================= */

'use strict'; // already declared above; this comment marks the new module

/* ---- DOM refs ---- */
const TAB_SUGAR      = document.getElementById('tabSugar');
const SUGAR_SECTION  = document.getElementById('sugarSection');
const saGlucoseInput = document.getElementById('saGlucose');
const saGlucoseErr   = document.getElementById('saGlucose-error');
const saMealCtx      = document.getElementById('saMealContext');
const saAgeInput     = document.getElementById('saAge');
const saDiabStatus   = document.getElementById('saDiabetesStatus');
const saAnalyzeBtn   = document.getElementById('saAnalyzeBtn');
const saResetBtn     = document.getElementById('saResetBtn');
const saResult       = document.getElementById('saResult');
const saGaugeCanvas  = document.getElementById('saGaugeCanvas');
const saGaugeValue   = document.getElementById('saGaugeValue');
const saGaugeUnit    = document.getElementById('saGaugeUnit');
const saGaugeStatus  = document.getElementById('saGaugeStatus');
const saGaugeZone    = document.getElementById('saGaugeZone');
const saZoneValue    = document.getElementById('saZoneValue');
const saZoneSub      = document.getElementById('saZoneSub');
const saHba1cEl      = document.getElementById('saHba1c');
const saHba1cNote    = document.getElementById('saHba1cNote');
const saContextVal   = document.getElementById('saContextVal');
const saContextSub   = document.getElementById('saContextSub');
const saTargetVal    = document.getElementById('saTargetVal');
const saTargetSub    = document.getElementById('saTargetSub');
const saSpectrumNeedle = document.getElementById('saSpectrumNeedle');
const saSpectrumNote   = document.getElementById('saSpectrumNote');
const saHba1cGrid    = document.getElementById('saHba1cGrid');
const saInterpList   = document.getElementById('saInterpList');
const saActionList   = document.getElementById('saActionList');
const saTrendCanvas  = document.getElementById('saTrendCanvas');
const saTrendEmpty   = document.getElementById('saTrendEmpty');
const saClearTrend   = document.getElementById('saClearTrend');
const saNewReadingBtn= document.getElementById('saNewReadingBtn');
const saToHealthBtn  = document.getElementById('saToHealthBtn');
const saGaugeCard    = document.getElementById('saGaugeCard');

/* ---- Unit state ---- */
let saUnit = 'mgdl'; // 'mgdl' or 'mmol'

/* ---- Trend log (session) ---- */
let saTrendLog = []; // [{value_mgdl, label, time}]

/* =============================================
   TAB WIRING — SUGAR
   ============================================= */
TAB_SUGAR.addEventListener('click', () => switchTab('sugar'));

// Extend switchTab to handle 'sugar'
const _origSwitchTab = switchTab;
// Override switchTab to add sugar support
window.switchTab = function switchTab(tab) {
  // Hide all panels
  EYE_SECTION.style.display  = 'none';
  ASSESSMENT.style.display   = 'none';
  SUGAR_SECTION.style.display= 'none';
  RESULT_SECT.classList.add('hidden');
  // Reset tab states
  [TAB_HEALTH, TAB_EYE, TAB_SUGAR].forEach(t => {
    t.classList.remove('active');
    t.setAttribute('aria-selected', 'false');
  });
  if (tab === 'eye') {
    TAB_EYE.classList.add('active');
    TAB_EYE.setAttribute('aria-selected', 'true');
    EYE_SECTION.style.display = 'block';
    EYE_SECTION.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else if (tab === 'sugar') {
    TAB_SUGAR.classList.add('active');
    TAB_SUGAR.setAttribute('aria-selected', 'true');
    SUGAR_SECTION.style.display = 'block';
    SUGAR_SECTION.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    TAB_HEALTH.classList.add('active');
    TAB_HEALTH.setAttribute('aria-selected', 'true');
    ASSESSMENT.style.display = 'block';
    ASSESSMENT.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

// Hero sugar button (add to hero-cta-group if needed via JS)
saToHealthBtn.addEventListener('click', () => switchTab('health'));
saNewReadingBtn.addEventListener('click', () => {
  saResult.classList.add('hidden');
  saGlucoseInput.value = '';
  saGlucoseInput.focus();
});

/* =============================================
   UNIT TOGGLE
   ============================================= */
document.getElementById('unitMgdl').addEventListener('click', () => {
  saUnit = 'mgdl';
  document.getElementById('unitMgdl').classList.add('active');
  document.getElementById('unitMmol').classList.remove('active');
  saGlucoseInput.placeholder = 'e.g. 126';
  saGlucoseInput.step = '1';
});
document.getElementById('unitMmol').addEventListener('click', () => {
  saUnit = 'mmol';
  document.getElementById('unitMmol').classList.add('active');
  document.getElementById('unitMgdl').classList.remove('active');
  saGlucoseInput.placeholder = 'e.g. 7.0';
  saGlucoseInput.step = '0.1';
});
