/** Lets a circle in the color of the text spread from the pointer over matching elements. */
export function addRipples(selector: string) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("pointerdown", (event) => {
    const target = (event.target as Element).closest<HTMLElement>(selector);
    if (!target || target.matches(":disabled, .link, :has(:disabled)") || event.button || still.matches) return;
    const box = target.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    // Far enough to reach the corner that is farthest away.
    const radius = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.cssText = `left:${x - radius}px;top:${y - radius}px;width:${2 * radius}px;height:${2 * radius}px`;
    target.append(ripple);
    ripple.animate({ scale: [0.1, 1] }, { duration: 400, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "both" });
    ripple.animate({ opacity: [0.16, 0] }, { delay: 200, duration: 350, fill: "both" }).onfinish = () => ripple.remove();
  });
}
