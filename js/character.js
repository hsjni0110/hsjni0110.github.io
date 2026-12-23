document.querySelectorAll(".character-player").forEach((player) => {
  const button = player.querySelector("button");
  const current = player.querySelector(".sprite-current");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const count = Number(player.dataset.frameCount);
  const duration = Number(player.dataset.loopMs);
  let elapsed = 0,
    last = null,
    frame = 0;
  const position = (index) => `${(index % 2) * 100}% ${Math.floor(index / 2) * 100}%`;
  const render = () => {
    const progress = ((elapsed % duration) / duration) * count;
    const index = Math.floor(progress);
    current.style.backgroundPosition = position(index);
    player.dataset.frame = String(index);
  };
  const tick = (now) => {
    if (player.dataset.playing !== "true" || document.hidden) return;
    if (last !== null) elapsed += Math.min(now - last, 100);
    last = now;
    render();
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    last = null;
    if (!document.hidden) frame = requestAnimationFrame(tick);
  };
  const setPlaying = (playing) => {
    cancelAnimationFrame(frame);
    last = null;
    player.dataset.playing = String(playing && !motion.matches);
    button.textContent = motion.matches
      ? "정지 화면"
      : player.dataset.playing === "true"
        ? "움직임 일시정지"
        : "움직임 재생";
    button.disabled = motion.matches;
    if (motion.matches) elapsed = 0;
    render();
    if (player.dataset.playing === "true") start();
  };
  button.hidden = false;
  setPlaying(true);
  button.addEventListener("click", () => setPlaying(player.dataset.playing !== "true"));
  motion.addEventListener("change", () => setPlaying(false));
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(frame);
    last = null;
    if (!document.hidden && player.dataset.playing === "true") start();
  });
  window.addEventListener("pagehide", () => cancelAnimationFrame(frame), { once: true });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && player.dataset.playing === "true") start();
  });
});
