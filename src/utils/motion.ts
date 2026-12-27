/**
 * Apple / macOS-grade critically damped motion curves.
 * Zero cartoonish bounce, zero sluggish lag — smooth deceleration and GPU-first transforms.
 */

export const EASE_FLUID = [0.32, 0.72, 0, 1] as const;
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const TRANSITION_SHEET = {
  duration: 0.32,
  ease: EASE_FLUID,
};

export const TRANSITION_FAST = {
  duration: 0.18,
  ease: EASE_FLUID,
};

export const TRANSITION_MEDIUM = {
  duration: 0.28,
  ease: EASE_FLUID,
};

// Critically damped spring (damping ratio ~1.0, zero wobble) for layoutId & layout glides
export const SPRING_CRISP = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 40,
  mass: 1,
};

export const SPRING_SMOOTH = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 36,
  mass: 1,
};
