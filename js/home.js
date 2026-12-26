const repos = document.querySelector("#repos");
const filters = document.querySelector("#repo-filters");
const account = "hsjni0110";
let projectState = { status: "loading", items: [] };

function projectCard({ name, description, language }) {
  const card = document.createElement("article");
  card.className = "repo-card";
  card.innerHTML = `<h3><a href="https://github.com/${account}/${encodeURIComponent(name)}"></a> ↗</h3>
    <p></p><span></span>`;
  card.querySelector("a").textContent = name;
  card.querySelector("p").textContent = description || "GitHub에서 코드와 문서를 확인하세요.";
  card.querySelector("span").textContent = language || "기타";
  return card;
}

function renderCards() {
  const { items, language } = projectState;
  const matches = items.filter((item) => !language || (item.language || "기타") === language);
  repos.replaceChildren(...matches.slice(0, 6).map(projectCard));
  for (const button of filters.children) {
    button.setAttribute("aria-pressed", String(button.value === language));
  }
}

function renderFilters(items) {
  const languages = new Set(items.map((item) => item.language || "기타"));
  const buttons = ["", ...languages].map((language) => {
    const button = document.createElement("button");
    button.type = "button";
    button.value = language;
    button.textContent = language || "전체";
    button.setAttribute("aria-controls", "repos");
    button.addEventListener("click", () => {
      projectState.language = language;
      renderCards();
    });
    return button;
  });
  filters.replaceChildren(...buttons);
}

function renderProjects() {
  const { status, items } = projectState;
  repos.dataset.status = status;
  filters.hidden = status !== "success";
  if (status === "loading") {
    repos.textContent = "프로젝트 로딩 중…";
  } else if (status === "error") {
    repos.innerHTML =
      '<div>프로젝트를 불러올 수 없습니다. <button class="button primary" type="button">재시도</button></div>';
    repos.querySelector("button").addEventListener("click", loadProjects);
  } else if (status === "empty") {
    repos.textContent = "표시할 프로젝트가 없습니다.";
  } else {
    renderFilters(items);
    renderCards();
  }
}

async function loadProjects() {
  projectState = { status: "loading", items: [] };
  renderProjects();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`https://api.github.com/users/${account}/repos?sort=updated&per_page=30`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    const items = data.filter(({ fork, name }) => !fork && name !== "shared-life");
    projectState = { status: items.length ? "success" : "empty", items, language: "" };
  } catch {
    projectState = { status: "error", items: [] };
  } finally {
    clearTimeout(timeout);
    renderProjects();
  }
}
// 목록 근처까지 읽은 경우에만 한 번 요청한다.
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    loadProjects();
  }, { rootMargin: "400px 0px" });
  observer.observe(document.querySelector("#repositories"));
} else {
  loadProjects();
}

const form = document.querySelector("#inquiry");
const fields = [...form.querySelectorAll("input, textarea")];
const feedback = form.querySelector('[role="status"]');
const errors = {};
form.hidden = false;

function validate(field) {
  const { id, value } = field;
  let error = "";
  if (!value.trim()) error = "필수 입력 항목입니다.";
  else if (id === "email" && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
    error = "이메일 주소를 확인해 주세요.";
  }
  errors[id] = error;
  field.setAttribute("aria-invalid", String(Boolean(errors[id])));
  document.querySelector(`#${id}-error`).textContent = errors[id];
}

fields.forEach((field) =>
  field.addEventListener("input", () => {
    validate(field);
    feedback.textContent = "";
  }),
);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  fields.forEach(validate);
  const invalid = fields.find((field) => errors[field.id]);
  if (invalid) {
    invalid.focus();
    return;
  }
  feedback.textContent = "입력 확인이 완료되었습니다.";
});
