/** Global motion language. Every animation on the site derives from these. */
export const ease = [0.22, 1, 0.36, 1] as const satisfies readonly [number, number, number, number];

export const motionTokens = {
  fast: 0.18,
  normal: 0.28,
  slow: 0.5,
  ease,
  revealDistance: 18,
  hoverLift: -3,
  stagger: 0.08,
  lineDraw: 1.2,
  milestoneStagger: 0.15,
} as const;
