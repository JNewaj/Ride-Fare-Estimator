# Ride Fare Estimator (Static frontend)

Simple single-page static app built with plain HTML, CSS, and JavaScript. Modern glassmorphism/neumorphism style and a light/dark theme.

Files:
- `index.html` — main page (form, theme toggle, result area)
- `style.css` — styles with CSS variables and responsive layout
- `script.js` — theme handling, calculation logic, interactivity

How to run
1. Open `index.html` in any modern browser (double-click or use your editor Live Server).

- Features
- Inputs for distance (km), waiting time (minutes), vehicle type (Bike / Auto / Car)
- Calculate button shows a breakdown (base, distance charge, waiting charge) and total fare
- Clear button resets the form
- Changing any input hides the previous result (auto-reset behavior)
- Light / Dark toggle at top (persisted in localStorage)

New behavior (custom base & Taka):
- You can now enter a custom Base fare in the form. If provided, this value overrides the vehicle default base fare for the calculation.
- All amounts are formatted in Bangladeshi Taka (BDT, symbol: ৳) rather than USD.

Fare logic
Total = base + distance * perKm + waiting * perMin

Rates:
- Bike: base=20, per km=8, per min=1
- Auto: base=30, per km=10, per min=1.5
- Car: base=50, per km=15, per min=2

Notes
- Currency formatting uses the browser locale and a small heuristic to pick a currency code (USD fallback). This is a lightweight approach since browsers don't expose a native currency code.
- The UI is responsive and uses CSS variables for easy theme/customization.

Customization ideas
- Add tip percentage and rounding options
- Persist last-used vehicle / values using localStorage
- Add unit switcher (km / miles) with conversion
