const API = "https://localhost:7256";
const API_LOGS = "https://localhost:7285";

// ----- Tema Claro/Escuro -----
function loadTheme() {
  const theme = localStorage.getItem("theme") || "light";
  document.documentElement.setAttribute("data-theme", theme);
}
function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
}
loadTheme();

// ----- Sessão -----
function checkSession() {
  if (!localStorage.getItem("nickname")) {
    window.location.href = "login.html"; // sem sessão -> vai pro login
  }
}

function logout() {
  localStorage.removeItem("nickname");
  window.location.href = "login.html"; // volta pro login
}

// ----- Navegação -----
function showPage(id) {
  document.querySelectorAll("main section").forEach(sec => sec.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
  if (id === "habitsPage") loadHabits();
  if (id === "progressPage") loadProgress();
}

// ----- CRUD Hábitos -----
async function loadHabits() {
  const nickname = localStorage.getItem("nickname");
  const res = await fetch(`${API}/habits?clientId=${nickname}`);
  const list = document.getElementById("habitsList");
  list.innerHTML = "";

  if (!res.ok) {
    list.innerHTML = "<p>Nenhum hábito encontrado</p>";
    return;
  }

  const data = await res.json();
  data.forEach(h => {
    const div = document.createElement("div");
    div.className = "habit-card";
    div.innerHTML = `
      <strong>${h.name}</strong><br>
      Tipo: ${h.goalType} | Meta: ${h.goal}<br>
      <button onclick="markDone(${h.id})">Marcar Hoje</button>
      <button onclick="deleteHabit(${h.id})">Excluir</button>
    `;
    list.appendChild(div);
  });
}

const habitForm = document.getElementById("habitForm");
if (habitForm) {
  habitForm.addEventListener("submit", async e => {
    e.preventDefault();
    const nickname = localStorage.getItem("nickname");
    const habit = {
      name: document.getElementById("name").value,
      goalType: document.getElementById("goalType").value,
      goal: parseInt(document.getElementById("goal").value),
      clientId: nickname
    };
    await fetch(`${API}/habits`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(habit)
    });
    e.target.reset();
    loadHabits();
  });
}

async function deleteHabit(id) {
  await fetch(`${API}/habits/${id}`, {method: "DELETE"});
  loadHabits();
}

async function markDone(id) {
  const nickname = localStorage.getItem("nickname");
  await fetch(`${API_LOGS}/logs?id=${id}&clientId=${nickname}`, {method: "POST"});
  loadHabits();
}

// ----- Progresso -----
async function loadProgress() {
  const nickname = localStorage.getItem("nickname");
  const res = await fetch(`${API_LOGS}/stats/weekly?clientId=${nickname}`);
  const list = document.getElementById("progressList");
  list.innerHTML = "";

  if (!res.ok) {
    list.innerHTML = "<p>Nenhum log semanal encontrado</p>";
    return;
  }

  const data = await res.json();
  if (data.length === 0) {
    list.innerHTML = "<p>Nenhum log semanal encontrado</p>";
    return;
  }

  list.innerHTML += `<p>Total de logs na semana: <strong>${data.length}</strong></p>`;

  data.forEach(log => {
    const div = document.createElement("div");
    div.className = "log-card";
    div.innerHTML = `
      <strong>${log.name}</strong><br>
      Data: ${log.date} | Tipo: ${log.goalType} | Quantidade: ${log.amount}
    `;
    list.appendChild(div);
  });
}

// ----- Medalhas -----
async function loadBadges() {
  const nickname = localStorage.getItem("nickname");
  const tipos = ["bronze", "prata", "ouro"];

  for (const tipo of tipos) {
    const list = document.getElementById(`${tipo}-list`);
    if (!list) continue;

    try {
      const res = await fetch(`${API_LOGS}/badges?badge=${tipo}&clientId=${nickname}`);
      if (!res.ok) {
        const msg = await res.text();
        list.innerHTML = `<li>${msg}</li>`;
        continue;
      }
      const data = await res.json();
      list.innerHTML = "";

      data.forEach(badge => {
        const li = document.createElement("li");
        li.textContent = `${badge.name} - conquistado em ${badge.date}`;
        list.appendChild(li);
      });
    } catch (err) {
      console.error("Erro ao carregar medalhas", err);
    }
  }
}

// ----- Início -----
checkSession();

// Detecta qual página estamos
if (window.location.pathname.includes("index.html")) {
  showPage("habitsPage");
} else if (window.location.pathname.includes("badges.html")) {
  loadBadges();
}
