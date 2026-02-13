
// small helper: pause marquee on hover for accessibility
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".strip.animate").forEach(strip => {
    const card = strip.closest(".card");
    if (!card) return;
    card.addEventListener("mouseenter", ()=> strip.style.animationPlayState = "paused");
    card.addEventListener("mouseleave", ()=> strip.style.animationPlayState = "running");
  });
});
