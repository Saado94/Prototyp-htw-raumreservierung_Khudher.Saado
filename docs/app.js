const state = {
  step: 1,
  campusId: null,
  buildingId: null,
  room: null,
  date: "",
  startTime: "",
  endTime: ""
};

const content = document.getElementById("content");
const stepCount = document.getElementById("stepCount");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function selectedCampus() {
  return campusData.find((campus) => campus.id === state.campusId);
}

function selectedBuilding() {
  return selectedCampus()?.buildings.find((building) => building.id === state.buildingId);
}

function setStep(step) {
  state.step = step;
  stepCount.textContent = `Schritt ${step} von 5`;

  document.querySelectorAll(".progress-step").forEach((item) => {
    const itemStep = Number(item.dataset.step);
    item.classList.toggle("active", itemStep === step);
    item.classList.toggle("done", itemStep < step);
  });

  render();
}

function render() {
  if (state.step === 1) renderCampus();
  if (state.step === 2) renderBuildings();
  if (state.step === 3) renderRooms();
  if (state.step === 4) renderDateTime();
  if (state.step === 5) renderConfirmation();
}

function renderCampus() {
  content.innerHTML = `
    <h2>Campus auswählen</h2>
    <p>Wähle den Standort für deine Lernraumreservierung.</p>
    <div class="option-grid">
      ${campusData.map((campus) => `
        <button class="option-card" type="button" data-campus="${campus.id}">
          <strong>${escapeHtml(campus.name)}</strong>
          <span>${campus.buildings.length} Gebäude</span>
        </button>
      `).join("")}
    </div>
  `;

  content.querySelectorAll("[data-campus]").forEach((button) => {
    button.addEventListener("click", () => {
      state.campusId = button.dataset.campus;
      state.buildingId = null;
      state.room = null;
      setStep(2);
    });
  });
}

function renderBuildings() {
  const campus = selectedCampus();
  content.innerHTML = `
    <h2>Gebäude auswählen</h2>
    <p>${escapeHtml(campus.name)}</p>
    <div class="option-grid">
      ${campus.buildings.map((building) => `
        <button class="option-card" type="button" data-building="${building.id}">
          <strong>${escapeHtml(building.name)}</strong>
          <span>${building.rooms.length} Lernräume</span>
        </button>
      `).join("")}
    </div>
    <div class="actions">
      <button class="button secondary" type="button" data-back="1">Zurück</button>
    </div>
  `;

  content.querySelectorAll("[data-building]").forEach((button) => {
    button.addEventListener("click", () => {
      state.buildingId = button.dataset.building;
      state.room = null;
      setStep(3);
    });
  });
  content.querySelector("[data-back]").addEventListener("click", () => setStep(1));
}

function renderRooms() {
  const campus = selectedCampus();
  const building = selectedBuilding();
  content.innerHTML = `
    <h2>Raum auswählen</h2>
    <p>${escapeHtml(campus.name)} · ${escapeHtml(building.name)}</p>
    <div class="option-grid">
      ${building.rooms.map((room) => `
        <button class="option-card" type="button" data-room="${room.id}">
          <strong>Raum ${escapeHtml(room.number)}</strong>
          <span>${escapeHtml(room.status)}</span>
        </button>
      `).join("")}
    </div>
    <div class="actions">
      <button class="button secondary" type="button" data-back="2">Zurück</button>
    </div>
  `;

  content.querySelectorAll("[data-room]").forEach((button) => {
    button.addEventListener("click", () => {
      state.room = building.rooms.find((room) => room.id === button.dataset.room);
      setStep(4);
    });
  });
  content.querySelector("[data-back]").addEventListener("click", () => setStep(2));
}

function todayIso() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function renderDateTime() {
  if (!state.date) state.date = todayIso();
  content.innerHTML = `
    <h2>Datum und Uhrzeit auswählen</h2>
    <p>Wähle einen 30-Minuten-Zeitraum oder einen längeren Zeitraum.</p>
    <div class="form-grid">
      <label>
        Datum
        <input id="date" type="date" min="${todayIso()}" value="${escapeHtml(state.date)}">
      </label>
      <label>
        Beginn
        <select id="startTime">
          ${timeOptions("08:00", "18:30", state.startTime || "10:00")}
        </select>
      </label>
      <label>
        Ende
        <select id="endTime">
          ${timeOptions("08:30", "19:00", state.endTime || "11:00")}
        </select>
      </label>
    </div>
    <div id="availability"></div>
    <div class="actions">
      <button class="button secondary" type="button" data-back="3">Zurück</button>
      <button class="button" type="button" id="checkAvailability">Verfügbarkeit prüfen</button>
    </div>
  `;

  content.querySelector("[data-back]").addEventListener("click", () => setStep(3));
  content.querySelector("#checkAvailability").addEventListener("click", () => {
    state.date = content.querySelector("#date").value;
    state.startTime = content.querySelector("#startTime").value;
    state.endTime = content.querySelector("#endTime").value;
    const availability = content.querySelector("#availability");

    if (!state.date) {
      availability.innerHTML = `<p class="notice error">Bitte wähle ein Datum.</p>`;
      return;
    }
    if (state.endTime <= state.startTime) {
      availability.innerHTML = `<p class="notice error">Die Endzeit muss nach der Startzeit liegen.</p>`;
      return;
    }

    availability.innerHTML = `
      <p class="notice">Der Zeitraum ist verfügbar. Du kannst zur Bestätigung fortfahren.</p>
      <div class="actions">
        <span></span>
        <button class="button" type="button" id="continueConfirmation">Weiter zur Bestätigung</button>
      </div>
    `;
    availability.querySelector("#continueConfirmation").addEventListener("click", () => setStep(5));
  });
}

function timeOptions(start, end, selected) {
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  const options = [];
  let minutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  while (minutes <= endMinutes) {
    const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
    const minute = String(minutes % 60).padStart(2, "0");
    const value = `${hour}:${minute}`;
    options.push(`<option value="${value}" ${value === selected ? "selected" : ""}>${value} Uhr</option>`);
    minutes += 30;
  }
  return options.join("");
}

function renderConfirmation() {
  const campus = selectedCampus();
  const building = selectedBuilding();
  content.innerHTML = `
    <h2>Reservierung bestätigen</h2>
    <dl class="summary">
      <dt>Campus</dt><dd>${escapeHtml(campus.name)}</dd>
      <dt>Gebäude</dt><dd>${escapeHtml(building.name)}</dd>
      <dt>Raum</dt><dd>Raum ${escapeHtml(state.room.number)} (${escapeHtml(state.room.status)})</dd>
      <dt>Datum</dt><dd>${escapeHtml(state.date)}</dd>
      <dt>Uhrzeit</dt><dd>${escapeHtml(state.startTime)}–${escapeHtml(state.endTime)} Uhr</dd>
    </dl>
    <div class="actions">
      <button class="button secondary" type="button" data-back="4">Zurück</button>
      <button class="button" type="button" id="confirmBooking">Reservierung bestätigen</button>
    </div>
  `;

  content.querySelector("[data-back]").addEventListener("click", () => setStep(4));
  content.querySelector("#confirmBooking").addEventListener("click", renderSuccess);
}

function renderSuccess() {
  stepCount.textContent = "Reservierung abgeschlossen";
  document.querySelectorAll(".progress-step").forEach((item) => {
    item.classList.remove("active");
    item.classList.add("done");
  });
  content.innerHTML = `
    <div class="success-icon" aria-hidden="true">✓</div>
    <h2>Reservierung bestätigt</h2>
    <p>Raum ${escapeHtml(state.room.number)} ist für dich von ${escapeHtml(state.startTime)} bis ${escapeHtml(state.endTime)} Uhr am ${escapeHtml(state.date)} reserviert.</p>
    <dl class="summary">
      <dt>Campus</dt><dd>${escapeHtml(selectedCampus().name)}</dd>
      <dt>Gebäude</dt><dd>${escapeHtml(selectedBuilding().name)}</dd>
    </dl>
    <div class="actions">
      <button class="button" type="button" id="newBooking">Neue Reservierung</button>
    </div>
  `;
  content.querySelector("#newBooking").addEventListener("click", () => {
    Object.assign(state, {
      step: 1,
      campusId: null,
      buildingId: null,
      room: null,
      date: "",
      startTime: "",
      endTime: ""
    });
    setStep(1);
  });
}

render();
