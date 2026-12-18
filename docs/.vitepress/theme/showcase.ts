// Divide the pinned distance equally, including reading time on the last step.
export function showcaseStep(distance: number, travel: number, count: number) {
  return Math.max(
    0,
    Math.min(count - 1, Math.floor((distance / travel) * count)),
  );
}
