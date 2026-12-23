const root = document.documentElement;
const themeButton = document.querySelector(".theme-toggle");
const menuButton = document.querySelector(".menu-toggle");
const menu = document.querySelector("#menu");
const header = document.querySelector(".site-header");
const topButton = document.querySelector(".to-top");

let theme = "light";
try {
  if (localStorage.getItem("theme") === "dark") theme = "dark";
} catch {
  /* 저장소가 차단된 경우 기본 테마 사용 */
}

function renderTheme() {
  root.dataset.theme = theme;
  themeButton.setAttribute("aria-pressed", String(theme === "dark"));
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#111c29" : "#edf7f8";
}

renderTheme();
themeButton.hidden = false;
themeButton.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  renderTheme();
  try {
    localStorage.setItem("theme", theme);
  } catch {
    /* 현재 페이지에서는 선택한 테마 유지 */
  }
});

menuButton.hidden = false;
function closeMenu() {
  menu.classList.remove("active");
  menuButton.setAttribute("aria-expanded", "false");
}
menuButton.addEventListener("click", () => {
  const open = menu.classList.toggle("active");
  menuButton.setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", (event) => {
  if (!menuButton.contains(event.target)) closeMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.classList.contains("active")) {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener("focusin", (event) => {
  if (!header.contains(event.target)) closeMenu();
});
matchMedia("(min-width: 768px)").addEventListener("change", closeMenu);
topButton.addEventListener("click", () => {
  header.querySelector(".wordmark").focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
});
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.2) continue;
        if (!reducedMotion.matches && !entry.target.contains(document.activeElement)) {
          entry.target.animate([{ opacity: 0.65 }, { opacity: 1 }], {
            duration: 180,
            easing: "cubic-bezier(.22,1,.36,1)",
          });
        }
        reveal.unobserve(entry.target);
      }
    },
    { threshold: 0.2 },
  );
  document.querySelectorAll("[data-reveal]").forEach((el) => reveal.observe(el));
}
const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
const sections = navLinks.map((link) => document.getElementById(link.hash.slice(1))).filter((el) => !!el);
let framePending = false;
const updateReading = () => {
  header.classList.toggle("scrolled", scrollY >= 60);
  topButton.hidden = scrollY < 300;
  const range = document.documentElement.scrollHeight - window.innerHeight;
  document.documentElement.style.setProperty(
    "--reading-progress",
    String(range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0),
  );
  const current = sections
    .filter((section) => section.getBoundingClientRect().top <= 160)
    .sort((a, b) => b.offsetTop - a.offsetTop)[0];
  for (const link of navLinks) {
    if (current && link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  framePending = false;
};
window.addEventListener(
  "scroll",
  () => {
    if (!framePending) {
      framePending = true;
      requestAnimationFrame(updateReading);
    }
  },
  { passive: true },
);
window.addEventListener("resize", updateReading);
document.querySelectorAll("details").forEach((el) =>
  el.addEventListener("toggle", () => {
    updateReading();
    if (el.open && !reducedMotion.matches) {
      for (const child of Array.from(el.children).slice(1)) {
        child.animate(
          [
            { opacity: 0, transform: "translateY(-4px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 180, easing: "ease-out" },
        );
      }
    }
  }),
);
updateReading();

const figures = document.querySelectorAll("[data-pencil]");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.intersectionRatio >= 0.2) {
          entry.target.classList.add("pencil-drawn");
          observer.unobserve(entry.target);
        }
    },
    { threshold: 0.2 },
  );
  figures.forEach((figure) => observer.observe(figure));
}
