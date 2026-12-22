// Text that keeps time. Has no dependencies, so the plain page gets it too.
const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s);
let skew = 0;
export const now = () => new Date(Date.now() + skew);

const asideFor = (h) => (h >= 23 || h < 6 ? "so I'm either asleep or shouldn't be awake." : h < 10 ? 'probably starting the day with coffee.' : h < 19 ? 'probably at my desk shipping something.' : 'winding down or still at the keyboard.');
const REVEAL = Date.UTC(2027, 4, 31, 18, 30); // 1 June 2027, 00:00 IST
export const daysLeft = () => (REVEAL - now()) / 864e5;
export const clock = { text: '' };
function tickText() {
  const d = now(), h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(d));
  clock.text = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(d).toLowerCase();
  $$('.clock').forEach((e) => (e.textContent = clock.text)); $$('.aside').forEach((e) => (e.textContent = asideFor(h)));
  const left = daysLeft(), up = Math.ceil(left), s = Math.max(0, Math.floor((left % 1) * 86400));
  if (left > 0) { $('#days').textContent = up; $('#days-unit').textContent = up === 1 ? 'day to go' : 'days to go'; $('#hms').textContent = `Down to the second: ${Math.floor(left)}d ${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; }
  else { $('#days').textContent = 'June'; $('#days-unit').textContent = '2027'; $('#hms').textContent = ''; }
}
tickText(); setInterval(tickText, 1000);
export function setNow(iso) { skew = Date.parse(iso) - Date.now(); tickText(); }
