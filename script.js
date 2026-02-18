const STORAGE_KEY = "goal-defender-state-v1";

const BASE_STATS = {
  damage: 10,
  speed: 1,
  range: 100,
  economy: 0,
};

const UPGRADE_CONFIG = [
  {
    id: "damage",
    name: "Damage Core",
    description: "+2 tower damage per level",
    baseCost: 20,
    growth: 1.4,
  },
  {
    id: "speed",
    name: "Rapid Fire",
    description: "+0.08x attack speed per level",
    baseCost: 25,
    growth: 1.45,
  },
  {
    id: "range",
    name: "Long Sight",
    description: "+7% range per level",
    baseCost: 18,
    growth: 1.35,
  },
  {
    id: "economy",
    name: "Resource Engine",
    description: "+4% bonus gold per level",
    baseCost: 30,
    growth: 1.5,
  },
];

const state = loadState();

const goalForm = document.querySelector("#goal-form");
const goalNameInput = document.querySelector("#goal-name");
const goalPointsInput = document.querySelector("#goal-points");
const goalList = document.querySelector("#goal-list");
const pointsEl = document.querySelector("#points");
const upgradeList = document.querySelector("#upgrade-list");

const damageValue = document.querySelector("#damage-value");
const speedValue = document.querySelector("#speed-value");
const rangeValue = document.querySelector("#range-value");
const economyValue = document.querySelector("#economy-value");

goalForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = goalNameInput.value.trim();
  const reward = Number(goalPointsInput.value);

  if (!name || Number.isNaN(reward) || reward < 1) return;

  state.goals.unshift({
    id: crypto.randomUUID(),
    name,
    reward,
    completed: false,
    createdAt: Date.now(),
  });

  goalForm.reset();
  goalPointsInput.value = "10";
  saveState();
  render();
});

function getUpgradeCost(config, level) {
  return Math.round(config.baseCost * config.growth ** level);
}

function markGoalComplete(goalId) {
  const goal = state.goals.find((item) => item.id === goalId);
  if (!goal || goal.completed) return;

  goal.completed = true;
  state.points += goal.reward;

  saveState();
  render();
}

function deleteGoal(goalId) {
  state.goals = state.goals.filter((item) => item.id !== goalId);
  saveState();
  render();
}

function buyUpgrade(upgradeId) {
  const config = UPGRADE_CONFIG.find((upgrade) => upgrade.id === upgradeId);
  if (!config) return;

  const currentLevel = state.upgrades[upgradeId] ?? 0;
  const cost = getUpgradeCost(config, currentLevel);

  if (state.points < cost) return;

  state.points -= cost;
  state.upgrades[upgradeId] = currentLevel + 1;

  saveState();
  render();
}

function computeStats() {
  const levels = state.upgrades;
  return {
    damage: BASE_STATS.damage + (levels.damage ?? 0) * 2,
    speed: BASE_STATS.speed + (levels.speed ?? 0) * 0.08,
    range: BASE_STATS.range + (levels.range ?? 0) * 7,
    economy: BASE_STATS.economy + (levels.economy ?? 0) * 4,
  };
}

function renderGoals() {
  goalList.textContent = "";

  if (!state.goals.length) {
    const empty = document.createElement("li");
    empty.className = "goal-meta";
    empty.textContent = "No goals yet. Add one to get started.";
    goalList.appendChild(empty);
    return;
  }

  const template = document.querySelector("#goal-item-template");

  state.goals.forEach((goal) => {
    const node = template.content.cloneNode(true);

    node.querySelector(".goal-title").textContent = goal.name;
    node.querySelector(".goal-meta").textContent = `${goal.reward} points • ${goal.completed ? "completed" : "active"}`;

    const completeBtn = node.querySelector(".complete-btn");
    completeBtn.disabled = goal.completed;
    completeBtn.textContent = goal.completed ? "Done" : "Complete";
    completeBtn.addEventListener("click", () => markGoalComplete(goal.id));

    node.querySelector(".delete-btn").addEventListener("click", () => deleteGoal(goal.id));

    goalList.appendChild(node);
  });
}

function renderUpgrades() {
  upgradeList.textContent = "";
  const template = document.querySelector("#upgrade-item-template");

  UPGRADE_CONFIG.forEach((upgrade) => {
    const level = state.upgrades[upgrade.id] ?? 0;
    const nextCost = getUpgradeCost(upgrade, level);

    const node = template.content.cloneNode(true);
    node.querySelector(".upgrade-name").textContent = upgrade.name;
    node.querySelector(".upgrade-desc").textContent = upgrade.description;
    node.querySelector(".upgrade-level").textContent = `Level ${level} • Next: ${nextCost} points`;

    const btn = node.querySelector(".upgrade-btn");
    btn.disabled = state.points < nextCost;
    btn.textContent = state.points >= nextCost ? "Upgrade" : "Not enough points";
    btn.addEventListener("click", () => buyUpgrade(upgrade.id));

    upgradeList.appendChild(node);
  });
}

function renderTowerStats() {
  const stats = computeStats();
  damageValue.textContent = String(stats.damage);
  speedValue.textContent = `${stats.speed.toFixed(2)}x`;
  rangeValue.textContent = `${stats.range}%`;
  economyValue.textContent = `${stats.economy}%`;
}

function render() {
  pointsEl.textContent = String(state.points);
  renderGoals();
  renderUpgrades();
  renderTowerStats();
}

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "");
    if (!parsed || typeof parsed !== "object") throw new Error("Bad state");

    return {
      points: Number(parsed.points) || 0,
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      upgrades: typeof parsed.upgrades === "object" && parsed.upgrades ? parsed.upgrades : {},
    };
  } catch {
    return {
      points: 0,
      goals: [],
      upgrades: {},
    };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

render();
