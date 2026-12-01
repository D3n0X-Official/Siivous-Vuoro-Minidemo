(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.ReplacementRules = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function intersects(a, b) {
    return a.start < b.end && b.start < a.end;
  }

  function totalMinutes(time) {
    const parts = time.split(":").map(Number);
    return parts[0] * 60 + parts[1];
  }

  function shiftMinutes(shift) {
    return totalMinutes(shift.end) - totalMinutes(shift.start);
  }

  function evaluateCandidate(candidate, shift, shifts, absentWorkerIds, weekLimit) {
    const reasons = [];
    let eligible = true;

    if (absentWorkerIds.includes(candidate.id)) {
      reasons.push({ type: "bad", text: "Merkitty sairaaksi." });
      eligible = false;
    } else {
      reasons.push({ type: "ok", text: "Ei ole merkitty sairaaksi." });
    }

    const missingSkills = (shift.requiredSkills || []).filter(
      skill => !candidate.skills.includes(skill)
    );
    if (missingSkills.length) {
      reasons.push({
        type: "bad",
        text: "Puuttuu pätevyys: " + missingSkills.join(", ") + "."
      });
      eligible = false;
    } else {
      reasons.push({ type: "ok", text: "Pätevyys täyttyy." });
    }

    const overlap = shifts.some(other =>
      other.id !== shift.id &&
      other.assignedWorkerIds.includes(candidate.id) &&
      other.day === shift.day &&
      intersects(
        { start: totalMinutes(shift.start), end: totalMinutes(shift.end) },
        { start: totalMinutes(other.start), end: totalMinutes(other.end) }
      )
    );

    if (overlap) {
      reasons.push({ type: "bad", text: "Vuoro on päällekkäin toisen vuoron kanssa." });
      eligible = false;
    } else {
      reasons.push({ type: "ok", text: "Ei päällekkäistä vuoroa." });
    }

    const extraHours = shiftMinutes(shift) / 60;
    const projectedHours = candidate.weekHours + extraHours;
    const overtime = projectedHours > weekLimit;
    if (overtime) {
      reasons.push({
        type: "warning",
        text: "Viikkotunnit: " + projectedHours + " / " + weekLimit +
          " h. Ylityötunnit " + (projectedHours - weekLimit) + " h."
      });
    } else {
      reasons.push({
        type: "ok",
        text: "Viikkotunnit: " + projectedHours + " / " + weekLimit + " h."
      });
    }

    return {
      candidate,
      eligible,
      overtime,
      projectedHours,
      reasons
    };
  }

  function findCandidates(workers, shift, shifts, absentWorkerIds, weekLimit) {
    return workers
      .map(worker => evaluateCandidate(worker, shift, shifts, absentWorkerIds, weekLimit))
      .filter(result => result.eligible)
      .sort((a, b) => {
        if (a.overtime !== b.overtime) return a.overtime ? 1 : -1;
        return b.projectedHours - a.projectedHours;
      });
  }

  return {
    evaluateCandidate,
    findCandidates,
    shiftMinutes
  };
}));
