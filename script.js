/*
  script.js
  Handles theme toggling and fare calculation logic.
*/

// Fare configuration per vehicle type (defaults)
const FARES = {
  bike:  { base: 20, perKm: 8,  perMin: 1   },
  cng:   { base: 30, perKm: 10, perMin: 1.5 },
  car:   { base: 50, perKm: 15, perMin: 2   }
};

// --- Helpers ---
function qs(sel){ return document.querySelector(sel) }

// Minimal heuristic to pick a currency code from navigator.language
// This is a fallback heuristic; there's no standard browser API to get user's currency.
// Force currency to Bangladeshi Taka (BDT). The user requested Taka instead of USD.
function formatCurrency(value){
  const currency = 'BDT'; // BDT => ৳ (Taka)
  return new Intl.NumberFormat(navigator.language || 'en-US', { style: 'currency', currency }).format(value);
}

// --- DOM elements ---
const distanceEl = qs('#distance');
const waitingEl  = qs('#waiting');
const vehicleEl  = qs('#vehicle');
const calcBtn    = qs('#calculateBtn');
const clearBtn   = qs('#clearBtn');
const resultWrap = qs('#result');
const totalEl    = qs('#totalFare');
const distEl     = qs('#distanceCharge');
const waitEl     = qs('#waitingCharge');
const distCalcEl = qs('#distanceCalc');
const waitCalcEl = qs('#waitingCalc');
const form       = qs('#fareForm');
// Vehicle display element (emoji) shown above the result area
const currentVehicleEl = qs('#currentVehicle');

// Keep last computed total so the calculate button's nudge handler can use it
let lastTotal = 0;
let calcDetails = { distanceCalc: '', waitingCalc: '' };

// Theme toggle wiring
const themeToggle = qs('#themeToggle');
const THEME_KEY = 'rfe-theme';

function applyTheme(theme){
  if(theme === 'dark') document.body.setAttribute('data-theme','dark');
  else document.body.removeAttribute('data-theme');
  try{ localStorage.setItem(THEME_KEY, theme) }catch(e){}
}

function initTheme(){
  let stored = null;
  try{ stored = localStorage.getItem(THEME_KEY) }catch(e){}
  if(stored) return applyTheme(stored);
  // Default to OS preference if present
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(prefersDark ? 'dark' : 'light');
}

themeToggle.addEventListener('click', ()=>{
  const current = document.body.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// When any input changes, hide the previous result (auto-reset requirement)
[distanceEl, waitingEl, vehicleEl].forEach(el => {
  el.addEventListener('input', ()=>{
    hideResult();
  });
});

// When user selects a vehicle, update the vehicle emoji and trigger a small "bounce".
// This provides subtle feedback for selection without heavy animation.
vehicleEl.addEventListener('change', ()=>{
  const v = vehicleEl.value;
  // Map vehicle types to emoji
  const map = { bike: '🏍️', cng: '🛺', car: '🚗' };
  if(currentVehicleEl) currentVehicleEl.textContent = map[v] || '🚗';

  // Trigger bounce animation: remove class, force reflow, then add class so it can run repeatedly.
  if(currentVehicleEl){
    currentVehicleEl.classList.remove('bounce');
    void currentVehicleEl.offsetWidth;
    currentVehicleEl.classList.add('bounce');
  }
});

// updateVisibleVehicle removed (no animation to show)

clearBtn.addEventListener('click', ()=>{
  form.reset();
  hideResult();
  // Reset to defaults: update vehicle display emoji and remove animation classes
  const map = { bike: '🏍️', cng: '🛺', car: '🚗' };
  if(currentVehicleEl){
    currentVehicleEl.classList.remove('bounce','nudge');
    // vehicleEl has been reset to first option by form.reset(); reflect that in the display
    currentVehicleEl.textContent = map[vehicleEl.value] || '🏍️';
  }
  // bring focus back to first field for convenience
  distanceEl.focus();
});

function showResult(){
  resultWrap.hidden = false;
  // small fade-in via CSS class
  requestAnimationFrame(()=> resultWrap.classList.add('show'));
}
function hideResult(){
  resultWrap.classList.remove('show');
  // hide after animation for accessibility
  setTimeout(()=> resultWrap.hidden = true, 300);
}

function calculateFare(){
  const vehicle = vehicleEl.value;
  const cfg = FARES[vehicle] || FARES.car;
  // Parse inputs
  let distance = parseFloat(distanceEl.value);
  let waiting  = parseFloat(waitingEl.value);
  if(Number.isNaN(distance) || distance < 0) distance = 0;
  if(Number.isNaN(waiting) || waiting < 0) waiting = 0;

  const distanceCharge = distance * cfg.perKm;
  const waitingCharge  = waiting * cfg.perMin;
  const total = distanceCharge + waitingCharge;

  // store last total for use by the nudge -> show flow
  lastTotal = total;
  
  // Store calculation details for display
  calcDetails.distanceCalc = `${distance} km × ৳${cfg.perKm}/km`;
  calcDetails.waitingCalc = `${waiting} min × ৳${cfg.perMin}/min`;

  // Update UI (formatted)
  distCalcEl.textContent = calcDetails.distanceCalc;
  waitCalcEl.textContent = calcDetails.waitingCalc;
  distEl.textContent = formatCurrency(distanceCharge);
  waitEl.textContent = formatCurrency(waitingCharge);
  totalEl.textContent = formatCurrency(total);

  // Do not show the result here — the Calculate button will trigger the nudge animation
  // and the result will be revealed when that completes. This keeps control of timing
  // in one place (the click handler) so the animation sequence is predictable.
}

// playVehicleAnimation removed (vehicle animations deleted)

// Simple count-up animation for totals (animates text content of element)
function animateCountUp(el, target, duration){
  const start = performance.now();
  const initial = 0;
  function frame(now){
    const t = Math.min(1, (now - start) / duration);
    const eased = t < 0.5 ? 2*t*t : -1 + (4 - 2*t)*t; // easeInOutQuad-like
    const value = initial + (target - initial) * eased;
    el.textContent = formatCurrency(Math.round(value * 100) / 100);
    if(t < 1) requestAnimationFrame(frame);
    else el.textContent = formatCurrency(target);
  }
  requestAnimationFrame(frame);
}

/*
  Click handler flow:
  1) Validate inputs and compute fare (calculateFare() updates UI values but does not show result).
  2) Trigger a short forward "nudge" animation on the vehicle emoji.
     - We attach an `animationend` handler so we know when the nudge finishes.
  3) When nudge ends, reveal the result with a subtle fade-in + scale animation and run the numeric count-up.

  This uses the `void el.offsetWidth` trick to reliably restart animations multiple times.
*/
calcBtn.addEventListener('click', ()=>{
  // small UX: if distance is empty, focus and don't calculate
  if(!distanceEl.value){ distanceEl.focus(); return }

  // Compute charges and update the UI fields
  calculateFare();

  // Show result immediately (with fade-in-scale animation)
  resultWrap.hidden = false;
  resultWrap.classList.remove('fade-in-scale');
  // force reflow so animation restarts
  void resultWrap.offsetWidth;
  resultWrap.classList.add('fade-in-scale');
  resultWrap.classList.add('show');
  // Animate the numeric total
  animateCountUp(totalEl, lastTotal, 700);

  // Trigger nudge animation on vehicle emoji simultaneously (if present)
  if(currentVehicleEl){
    currentVehicleEl.classList.remove('nudge');
    void currentVehicleEl.offsetWidth;
    currentVehicleEl.classList.add('nudge');
  }
});

// Initialize app
initTheme();
// Initialize the visible rider to match the first vehicle option (bike by default)
// No vehicle animation to initialize

/*
  Accessibility note:
  - The result container uses aria-live="polite" and is hidden when empty.
  - Inputs have clear labels and focus styles.
*/
