/* Mooncalf moon phase, shared by every page.
   The phase is worked out from the Moon's and Sun's ecliptic longitudes:
   0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
   Accurate to within about an hour of the true phase.

   Any element with a data-moon attribute is filled with tonight's moon
   from the Mooncalf Moons font, e.g. <span class="moon" data-moon aria-hidden="true"></span> */
window.MooncalfMoon = (() => {
  /* Keys of the Mooncalf Moons font in phase order: moon00 (new) to moon29. */
  const KEYS = "qwertyuiop[]\\asdfghjkl;'zxcvbn";
  const SYNODIC = 29.530588853;
  const rad = d => d * Math.PI / 180;

  function phaseAt(date) {
    const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
    const g = rad((357.529 + 0.98560028 * d) % 360);
    const ls = 280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
    const M = rad(134.963 + 13.064993 * d), F = rad(93.272 + 13.229350 * d), D = rad(297.850 + 12.190749 * d);
    const lm = 218.316 + 13.176396 * d + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D)
             + 0.214 * Math.sin(2 * M) - 0.186 * Math.sin(g) - 0.114 * Math.sin(2 * F);
    return ((((lm - ls) % 360) + 360) % 360) / 360;
  }

  /* Which of the 30 moon glyphs (0 to 29) is closest to phase p. */
  const keyIndex = p => Math.round(p * SYNODIC) % 30;

  function phaseName(p) {
    if (p < 0.034 || p > 0.966) return 'new moon';
    if (p < 0.216) return 'waxing crescent';
    if (p < 0.284) return 'first quarter';
    if (p < 0.466) return 'waxing gibbous';
    if (p < 0.534) return 'full moon';
    if (p < 0.716) return 'waning gibbous';
    if (p < 0.784) return 'last quarter';
    return 'waning crescent';
  }

  const keyFor = date => KEYS[keyIndex(phaseAt(date))];

  function fill(date = new Date()) {
    const key = keyFor(date);
    document.querySelectorAll('[data-moon]').forEach(el => { el.textContent = key; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => fill());
  else fill();

  return { KEYS, SYNODIC, phaseAt, keyIndex, phaseName, keyFor, fill };
})();
