const DEMO_VERSION = "1";
const STORAGE_KEY = "sijaisautomaatti-state-v" + DEMO_VERSION;
const WEEK_LIMIT = 40;

const workers = [
  { id: "tiina", name: "Tiina Niemi", skills: ["kemikaalit", "hygienia"], weekHours: 32 },
  { id: "mikko", name: "Mikko Laine", skills: ["hygienia", "kone"], weekHours: 24 },
  { id: "sara", name: "Sara Koski", skills: ["kemikaalit", "kone"], weekHours: 38 },
  { id: "aino", name: "Aino Lehto", skills: ["kemikaalit", "hygienia", "kone"], weekHours: 38 },
  { id: "pekka", name: "Pekka Salo", skills: ["hygienia"], weekHours: 38 },
  { id: "nora", name: "Nora Ranta", skills: ["kemikaalit"], weekHours: 40 }
];

const baseShifts = [
  { id: "ma1", day: "Ma", time: "07:00–12:00", start: "07:00", end: "12:00", place: "Toimisto", requiredSkills: ["kemikaalit"], assignedWorkerIds: ["nora"] },
  { id: "ma2", day: "Ma", time: "12:30–17:30", start: "12:30", end: "17:30", place: "Terveysasema", requiredSkills: ["hygienia"], assignedWorkerIds: ["mikko"] },
  { id: "ti1", day: "Ti", time: "08:00–12:00", start: "08:00", end: "12:00", place: "Toimisto", requiredSkills: ["kemikaalit"], assignedWorkerIds: ["nora"] },
  { id: "ti2", day: "Ti", time: "12:00–16:00", start: "12:00", end: "16:00", place: "Terveysasema", requiredSkills: ["hygienia"], assignedWorkerIds: ["mikko"] },
  { id: "ti3", day: "Ti", time: "07:00–12:00", start: "07:00", end: "12:00", place: "Koulu", requiredSkills: ["kemikaalit", "hygienia"], assignedWorkerIds: ["aino", "pekka"] },
  { id: "ti4", day: "Ti", time: "07:00–12:00", start: "07:00", end: "12:00", place: "Kauppakeskus", requiredSkills: ["kemikaalit"], assignedWorkerIds: ["tiina"] },
  { id: "ke1", day: "Ke", time: "08:00–12:00", start: "08:00", end: "12:00", place: "Toimisto", requiredSkills: ["kemikaalit"], assignedWorkerIds: ["nora"] },
  { id: "ke2", day: "Ke", time: "13:00–17:00", start: "13:00", end: "17:00", place: "Kauppakeskus", requiredSkills: ["hygienia", "kone"], assignedWorkerIds: ["aino"] },
  { id: "ke3", day: "Ke", time: "08:00–12:00", start: "08:00", end: "12:00", place: "Terveysasema", requiredSkills: ["hygienia"], assignedWorkerIds: ["tiina"] },
  { id: "ke4", day: "Ke", time: "08:00–12:00", start: "08:00", end: "12:00", place: "Hotelli", requiredSkills: ["kone"], assignedWorkerIds: ["sara"] },
  { id: "to1", day: "To", time: "06:30–11:30", start: "06:30", end: "11:30", place: "Hotelli", requiredSkills: ["hygienia"], assignedWorkerIds: ["pekka"] },
  { id: "to2", day: "To", time: "12:00–16:00", start: "12:00", end: "16:00", place: "Terveysasema", requiredSkills: ["hygienia"], assignedWorkerIds: ["tiina"] },
  { id: "pe1", day: "Pe", time: "08:00–12:00", start: "08:00", end: "12:00", place: "Kauppakeskus", requiredSkills: ["kone"], assignedWorkerIds: ["sara"] }
];

let state = loadState();
let selectedShiftId = null;
let toastTimer = null;

function createInitialState() {
  return {
    shifts: JSON.parse(JSON.stringify(baseShifts)),
    absentWorkerIds: [],
    events: [],
    escalations: {}
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (error) {
    console.warn("Tallennuksen lukeminen epäonnistui.", error);
  }
  return createInitialState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    showToast("Muutos toimii tällä istunnolla, mutta tallennus ei onnistunut.");
  }
}

function getWorker(id) {
  return workers.find(worker => worker.id === id);
}

function getShift(id) {
  return state.shifts.find(shift => shift.id === id);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatSkills(skills) {
  const labels = { kemikaalit: "kemikaalit", hygienia: "hygienia", kone: "kone" };
  return skills.map(skill => labels[skill] || skill).join(", ");
}

function addEvent(text) {
  const now = new Date();
  state.events.unshift({
    time: now.toLocaleTimeString("fi-FI", { hour: "2-digit", minute: "2-digit" }),
    text
  });
}

function markSick(shiftId, workerId) {
  if (state.absentWorkerIds.includes(workerId)) return;
  const shift = getShift(shiftId);
  const worker = getWorker(workerId);
  state.absentWorkerIds.push(workerId);
  selectedShiftId = shiftId;
  addEvent(worker.name + " merkitty sairaaksi: " + shift.place + " " + shift.time + ".");
  saveState();
  render();
  showToast(worker.name + " vapautti vuoron.");
}

function findReplacement(shiftId) {
  selectedShiftId = shiftId;
  const shift = getShift(shiftId);
  const candidateResults = ReplacementRules.findCandidates(
    workers,
    shift,
    state.shifts,
    state.absentWorkerIds,
    WEEK_LIMIT
  );
  render();
  if (candidateResults.length === 0) {
    showToast("Sopivaa sijaa ei löytynyt. Voit eskaloida vuoron.");
  }
}

function assignWorker(shiftId, workerId, isOvertime) {
  const shift = getShift(shiftId);
  const worker = getWorker(workerId);
  shift.assignedWorkerIds = [workerId];
  state.absentWorkerIds = state.absentWorkerIds.filter(id => id !== workerId);
  addEvent(worker.name + " valittu sijaiseksi kohteeseen " + shift.place + "." +
    (isOvertime ? " Vahvistettu ylityönä." : ""));
  saveState();
  selectedShiftId = null;
  render();
  showToast(worker.name + " on nyt vuorossa.");
}

function escalateShift(shiftId) {
  const shift = getShift(shiftId);
  const draft = "Hei, " + shift.place + " -kohteen vuoro " + shift.day +
    " " + shift.time + " on avoinna. Voitteko auttaa sijaisen järjestämisessä?";
  state.escalations[shiftId] = draft;
  addEvent("Vuoro eskaloitu: " + shift.place + " " + shift.day + " " + shift.time + ".");
  saveState();
  render();
  showToast("Eskalaatio kirjattu lokiin.");
}

function resetDemo() {
  state = createInitialState();
  selectedShiftId = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Tallennuksen poisto epäonnistui.", error);
  }
  render();
  showToast("Demotiedot palautettu.");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function render() {
  const openCount = state.shifts.filter(shift =>
    shift.assignedWorkerIds.every(id => state.absentWorkerIds.includes(id))
  ).length;
  document.getElementById("open-count").textContent = openCount;
  document.getElementById("last-event").textContent =
    state.events.length ? state.events[0].text : "Ei vielä tapahtumia";
  document.getElementById("week-status").textContent =
    state.events.length ? state.events.length + " lokitapahtumaa" : "Valmiit esimerkit";
  renderWeek();
  renderCandidates();
  renderLog();
}

function renderWeek() {
  const days = [
    ["Ma", "Maanantai"],
    ["Ti", "Tiistai"],
    ["Ke", "Keskiviikko"],
    ["To", "Torstai"],
    ["Pe", "Perjantai"]
  ];
  const weekView = document.getElementById("week-view");
  weekView.innerHTML = days.map(([day, name]) => {
    const shifts = state.shifts.filter(shift => shift.day === day);
    return '<div class="day-row">' +
      '<div class="day-name">' + name + '</div>' +
      '<div class="day-shifts">' +
      shifts.map(renderShift).join("") +
      '</div></div>';
  }).join("");
}

function renderShift(shift) {
  const isOpen = shift.assignedWorkerIds.every(id => state.absentWorkerIds.includes(id));
  const selected = selectedShiftId === shift.id;
  const workerRows = shift.assignedWorkerIds.map(id => {
    const worker = getWorker(id);
    const sick = state.absentWorkerIds.includes(id);
    return '<div class="worker-row">' +
      '<span class="worker-name ' + (sick ? "sick" : "") + '">' +
      escapeHtml(worker.name) +
      (sick ? " (sairas)" : "") +
      '</span>' +
      (!sick
        ? '<button class="button button-danger button-small" type="button" data-action="sick" data-shift="' + shift.id + '" data-worker="' + id + '">Merkitse sairaaksi</button>'
        : '<span class="muted">Avoin vuoro</span>') +
      '</div>';
  }).join("");

  return '<article class="shift-card ' + (isOpen ? "open " : "") + (selected ? "selected" : "") + '">' +
    '<div class="shift-head">' +
    '<div><div class="shift-title">' + escapeHtml(shift.place) + '</div>' +
    '<div class="shift-time">' + escapeHtml(shift.time) + '</div></div>' +
    '<span class="shift-time">' + escapeHtml(formatSkills(shift.requiredSkills)) + '</span>' +
    '</div>' +
    '<div class="shift-meta">' + (isOpen ? "Avoin vuoro" : "Päätoiminen työntekijä") + '</div>' +
    workerRows +
    (isOpen
      ? '<button class="button button-small" type="button" data-action="find" data-shift="' + shift.id + '">Etsi sijainen</button>'
      : "") +
    '</article>';
}

function renderCandidates() {
  const view = document.getElementById("candidate-view");
  if (!selectedShiftId) {
    view.innerHTML = '<p class="muted">Valitse avoin vuoro “Etsi sijainen” -napista.</p>';
    return;
  }

  const shift = getShift(selectedShiftId);
  const results = ReplacementRules.findCandidates(
    workers,
    shift,
    state.shifts,
    state.absentWorkerIds,
    WEEK_LIMIT
  );
  const normal = results.filter(result => !result.overtime);
  const overtime = results.filter(result => result.overtime);
  const evaluated = workers.map(worker =>
    ReplacementRules.evaluateCandidate(worker, shift, state.shifts, state.absentWorkerIds, WEEK_LIMIT)
  );
  const rejected = evaluated.filter(result => !result.eligible);

  let html = '<h3>' + escapeHtml(shift.place) + ' · ' + escapeHtml(shift.day) + ' ' +
    escapeHtml(shift.time) + '</h3>';

  if (normal.length) {
    html += '<p><strong>Sopivat ehdokkaat</strong></p>';
    html += normal.map(result => renderCandidate(result, false)).join("");
  }
  if (overtime.length) {
    html += '<p><strong>Vain ylityö mahdollinen</strong></p>';
    html += overtime.map(result => renderCandidate(result, true)).join("");
  }

  if (!normal.length && !overtime.length) {
    html += '<div class="escalation-box">' +
      '<strong>Ei sopivaa sijaista</strong>' +
      '<p>Vuoro voidaan eskaloida, jos työ ei ole mahdollista hoitaa nykyisillä ehdokkailla.</p>' +
      '<button class="button button-secondary" type="button" data-action="escalate" data-shift="' +
      shift.id + '">Eskaloida vuoro</button>' +
      '</div>';
  }

  if (rejected.length) {
    html += '<p><strong>Miksi muut eivät sovi</strong></p>';
    html += rejected.map(result => renderCandidate(result, false, true)).join("");
  }

  if (state.escalations[shift.id]) {
    html += '<div class="escalation-box">' +
      '<strong>Viesti asiakkaalle</strong>' +
      '<textarea class="message-draft" aria-label="Viesti asiakkaalle">' +
      escapeHtml(state.escalations[shift.id]) +
      '</textarea>' +
      '<button class="button button-secondary" type="button" data-action="copy" data-shift="' +
      shift.id + '">Kopioi viestiluonnos</button>' +
      '</div>';
  }

  view.innerHTML = html;
}

function renderCandidate(result, overtime, rejectedCard) {
  const worker = result.candidate;
  const status = rejectedCard
    ? '<span class="fit-status bad">Ei sovi</span>'
    : overtime
      ? '<span class="fit-status bad">Ylityö</span>'
      : '<span class="fit-status">Sopii</span>';
  const reasons = result.reasons.map(reason =>
    '<li class="' + reason.type + '">' + escapeHtml(reason.text) + '</li>'
  ).join("");
  let action = "";
  if (!rejectedCard) {
    action = overtime
      ? '<button class="button button-secondary" type="button" data-action="assign" data-shift="' +
        selectedShiftId + '" data-worker="' + worker.id + '" data-overtime="true">Hyväksy ylityönä</button>'
      : '<button class="button" type="button" data-action="assign" data-shift="' +
        selectedShiftId + '" data-worker="' + worker.id + '" data-overtime="false">Valitse sijaiseksi</button>';
  }
  return '<article class="candidate-card ' + (overtime ? "over " : "") + (rejectedCard ? "rejected" : "") + '">' +
    '<div class="candidate-head"><span class="candidate-name">' + escapeHtml(worker.name) + '</span>' + status + '</div>' +
    '<ul class="reason-list">' + reasons + '</ul>' +
    action +
    '</article>';
}

function renderLog() {
  const log = document.getElementById("event-log");
  if (!state.events.length) {
    log.innerHTML = "<li><span class=\"event-time\">-</span><span>Lokissa ei ole vielä tapahtumia.</span></li>";
    return;
  }
  log.innerHTML = state.events.map(event =>
    '<li><span class="event-time">' + escapeHtml(event.time) + '</span>' +
    '<span>' + escapeHtml(event.text) + '</span></li>'
  ).join("");
}

document.addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  const action = button.dataset.action;

  if (action === "sick") markSick(button.dataset.shift, button.dataset.worker);
  if (action === "find") findReplacement(button.dataset.shift);
  if (action === "assign") assignWorker(
    button.dataset.shift,
    button.dataset.worker,
    button.dataset.overtime === "true"
  );
  if (action === "escalate") escalateShift(button.dataset.shift);
  if (action === "copy") {
    const draft = state.escalations[button.dataset.shift] || "";
    try {
      await navigator.clipboard.writeText(draft);
      showToast("Viesti kopioitu.");
    } catch (error) {
      showToast("Kopiointi ei onnistunut. Voit valita tekstin kentästä.");
    }
  }
});

document.getElementById("reset-button").addEventListener("click", resetDemo);

document.getElementById("theme-button").addEventListener("click", event => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  event.currentTarget.textContent = dark ? "Vaalea teema" : "Tumma teema";
  try {
    localStorage.setItem(STORAGE_KEY + "-theme", dark ? "dark" : "light");
  } catch (error) {
    console.warn("Teeman tallennus epäonnistui.", error);
  }
});

try {
  const theme = localStorage.getItem(STORAGE_KEY + "-theme");
  if (theme === "dark") {
    document.documentElement.dataset.theme = "dark";
    document.getElementById("theme-button").textContent = "Vaalea teema";
  }
} catch (error) {
  console.warn("Teeman lukeminen epäonnistui.", error);
}

render();
