const STORAGE_KEY = "todo-app-data-v1";

const taskInput = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const stats = document.getElementById("stats");
const filterBtns = document.querySelectorAll(".filter-btn");
const userSelect = document.getElementById("userSelect");
const userForm = document.getElementById("userForm");
const userInput = document.getElementById("userInput");
const taskDate = document.getElementById("taskDate");
const taskTime = document.getElementById("taskTime");
const taskWorkspace = document.getElementById("taskWorkspace");
const notice = document.getElementById("notice");

let data = { users: [], activeUserId: null };
let currentFilter = "all";
let storageUnavailable = false;

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function showNotice(message) {
  notice.textContent = message;
}

function isValidData(value) {
  return value &&
    Array.isArray(value.users) &&
    value.users.every((user) =>
      user &&
      typeof user.id === "string" &&
      typeof user.name === "string" &&
      user.days &&
      typeof user.days === "object" &&
      !Array.isArray(user.days) &&
      Object.values(user.days).every((tasks) =>
        Array.isArray(tasks) &&
        tasks.every((task) =>
          task &&
          (typeof task.id === "string" || typeof task.id === "number") &&
          typeof task.text === "string" &&
          typeof task.completed === "boolean" &&
          (task.time === undefined || typeof task.time === "string")
        )
      )
    ) &&
    (value.activeUserId === null ||
      typeof value.activeUserId === "string");
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return;

    const parsed = JSON.parse(saved);
    if (!isValidData(parsed)) {
      throw new Error("Saved data has an invalid format.");
    }

    data = parsed;
    if (!data.users.some((user) => user.id === data.activeUserId)) {
      data.activeUserId = data.users.length ? data.users[0].id : null;
    }
  } catch (error) {
    storageUnavailable = true;
    showNotice("تعذر قراءة البيانات المحفوظة. لن يتم تعديلها حتى لا تفقد سجلاتك.");
    console.error("Could not load saved todo data:", error);
  }
}

function saveData() {
  if (storageUnavailable) {
    showNotice("التخزين غير متاح؛ لم يتم حفظ هذا التغيير.");
    return false;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    showNotice("");
    return true;
  } catch (error) {
    showNotice("تعذر حفظ البيانات في هذا المتصفح.");
    console.error("Could not save todo data:", error);
    return false;
  }
}

function getActiveUser() {
  return data.users.find((user) => user.id === data.activeUserId) || null;
}

function getTasksForSelectedDay() {
  const user = getActiveUser();
  if (!user) return [];

  const selectedDate = taskDate.value;
  if (!Array.isArray(user.days[selectedDate])) {
    user.days[selectedDate] = [];
  }
  return user.days[selectedDate];
}

function renderUsers() {
  userSelect.replaceChildren();

  data.users.forEach((user) => {
    const option = document.createElement("option");
    option.value = user.id;
    option.textContent = user.name;
    userSelect.appendChild(option);
  });

  userSelect.disabled = data.users.length === 0;
  if (data.activeUserId) userSelect.value = data.activeUserId;
  taskWorkspace.hidden = !getActiveUser();
  renderTasks();
}

function addUser(event) {
  event.preventDefault();
  const name = userInput.value.trim();
  if (!name) {
    showNotice("اكتب اسم المستخدم أولاً.");
    return;
  }

  if (data.users.some((user) => user.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showNotice("هذا المستخدم موجود بالفعل.");
    return;
  }

  const user = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name,
    days: {}
  };
  data.users.push(user);
  data.activeUserId = user.id;
  userInput.value = "";
  saveData();
  renderUsers();
  taskInput.focus();
}

function addTask() {
  const text = taskInput.value.trim();
  const user = getActiveUser();
  if (!text || !user) return;

  getTasksForSelectedDay().push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    completed: false,
    time: taskTime.value
  });

  taskInput.value = "";
  taskTime.value = "";
  saveData();
  renderTasks();
  taskInput.focus();
}

function toggleTask(id) {
  const tasks = getTasksForSelectedDay();
  const target = tasks.find((task) => task.id === id);
  if (!target) return;

  target.completed = !target.completed;
  saveData();
  renderTasks();
}

function updateTaskTime(id, value) {
  const target = getTasksForSelectedDay().find((task) => task.id === id);
  if (!target) return;

  target.time = value;
  saveData();
}

function editTask(id) {
  const target = getTasksForSelectedDay().find((task) => task.id === id);
  if (!target) return;

  const updatedText = prompt("عدّل نص المهمة:", target.text);
  if (updatedText === null) return;

  const cleanText = updatedText.trim();
  if (!cleanText) return;

  target.text = cleanText;
  saveData();
  renderTasks();
}

function deleteTask(id) {
  const user = getActiveUser();
  if (!user) return;

  user.days[taskDate.value] = getTasksForSelectedDay().filter((task) => task.id !== id);
  saveData();
  renderTasks();
}

function updateStats(tasks) {
  const total = tasks.length;
  const completedCount = tasks.filter((task) => task.completed).length;
  const pendingCount = total - completedCount;

  stats.textContent = `الإجمالي: ${total} | قيد التنفيذ: ${pendingCount} | مكتمل: ${completedCount}`;
}

function renderTasks() {
  taskList.replaceChildren();
  const tasks = getTasksForSelectedDay();
  const filteredTasks = tasks.filter((task) => {
    if (currentFilter === "done") return task.completed;
    if (currentFilter === "pending") return !task.completed;
    return true;
  });

  filteredTasks.forEach((task) => {
    const li = document.createElement("li");
    if (task.completed) li.classList.add("done");

    const leftDiv = document.createElement("div");
    leftDiv.className = "task-left";

    const badge = document.createElement("span");
    badge.className = "status-badge";
    badge.textContent = task.completed ? "مكتمل" : "قيد التنفيذ";

    const textSpan = document.createElement("span");
    textSpan.className = "task-text";
    textSpan.textContent = task.text;

    const timeInput = document.createElement("input");
    timeInput.type = "time";
    timeInput.className = "task-time";
    timeInput.value = task.time || "";
    timeInput.setAttribute("aria-label", `وقت المهمة: ${task.text}`);
    timeInput.addEventListener("change", () => updateTaskTime(task.id, timeInput.value));

    leftDiv.append(badge, textSpan, timeInput);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.className = "toggle-btn";
    toggleBtn.textContent = task.completed ? "إلغاء الإكمال" : "إكمال";
    toggleBtn.addEventListener("click", () => toggleTask(task.id));

    const editBtn = document.createElement("button");
    editBtn.className = "edit-btn";
    editBtn.textContent = "تعديل";
    editBtn.addEventListener("click", () => editTask(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "حذف";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    actionsDiv.append(toggleBtn, editBtn, deleteBtn);
    li.append(leftDiv, actionsDiv);
    taskList.appendChild(li);
  });

  updateStats(tasks);
}

userForm.addEventListener("submit", addUser);

userSelect.addEventListener("change", () => {
  data.activeUserId = userSelect.value || null;
  saveData();
  renderUsers();
});

addBtn.addEventListener("click", addTask);

taskInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addTask();
});

taskDate.addEventListener("change", () => {
  if (!taskDate.value) taskDate.value = localDateString(new Date());
  renderTasks();
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((filterBtn) => filterBtn.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

taskDate.value = localDateString(new Date());
loadData();
renderUsers();
