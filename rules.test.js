const test = require("node:test");
const assert = require("node:assert/strict");
const rules = require("./rules.js");

const workers = [
  { id: "a", name: "Aino", skills: ["kemikaalit", "hygienia"], weekHours: 32 },
  { id: "b", name: "Pekka", skills: ["hygienia"], weekHours: 36 },
  { id: "c", name: "Sara", skills: ["kemikaalit", "kone"], weekHours: 40 },
  { id: "d", name: "Nora", skills: ["kemikaalit", "hygienia"], weekHours: 40 }
];

const baseShift = {
  id: "shift",
  day: "Ti",
  start: "12:00",
  end: "16:00",
  requiredSkills: ["hygienia"]
};

test("pätevyys, sairaus ja päällekkäisyys arvioidaan eri syiksi", () => {
  const candidate = rules.evaluateCandidate(
    workers[2],
    baseShift,
    [baseShift],
    [],
    40
  );
  assert.equal(candidate.eligible, false);
  assert.ok(candidate.reasons.some(reason => reason.text.includes("Puuttuu pätevyys")));
});

test("tässä kelpaa vain 38 tunnin työntekijä ilman päällekkäisyyttä", () => {
  const shift = { ...baseShift, requiredSkills: ["hygienia"] };
  const allShifts = [
    shift,
    { id: "other", day: "Ke", start: "12:00", end: "16:00", assignedWorkerIds: ["a"] }
  ];
  const found = rules.findCandidates(workers, shift, allShifts, ["a"], 40);
  assert.equal(found[0].candidate.id, "b");
  assert.equal(found[0].overtime, false);
});

test("40 tunnin ylittyessä ehdokas merkitään ylityöksi", () => {
  const candidate = rules.evaluateCandidate(
    workers[3],
    baseShift,
    [baseShift],
    [],
    40
  );
  assert.equal(candidate.eligible, true);
  assert.equal(candidate.overtime, true);
  assert.equal(candidate.projectedHours, 44);
});

test("päällekkäinen vuoro estää ehdokkaan", () => {
  const overlapping = {
    id: "other",
    day: "Ti",
    start: "13:00",
    end: "15:00",
    assignedWorkerIds: ["a"]
  };
  const candidate = rules.evaluateCandidate(
    workers[0],
    baseShift,
    [baseShift, overlapping],
    [],
    40
  );
  assert.equal(candidate.eligible, false);
  assert.ok(candidate.reasons.some(reason => reason.text.includes("päällekkäin")));
});
