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

export const SPRING_MODAL = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 28,
  mass: 0.85,
};

export const MODAL_3D_INITIAL = {
  opacity: 0,
  scale: 0.94,
  y: 16,
  rotateX: 4,
  rotateY: 0,
  rotateZ: 0,
};

export const MODAL_3D_IDLE = {
  opacity: 1,
  scale: 1,
  y: 0,
  rotateX: 0,
  rotateY: 0,
  rotateZ: 0,
};

export const MODAL_3D_HOVER_CLOSE = {
  opacity: 1,
  scale: 0.985,
  y: 2,
  rotateX: 2.2,
  rotateY: -2.6,
  rotateZ: -0.75,
};

export const MODAL_3D_EXIT = {
  opacity: 0,
  scale: 0.91,
  y: 16,
  rotateX: 5.5,
  rotateY: -4.2,
  rotateZ: -1.1,
  transition: { duration: 0.22, ease: EASE_FLUID },
};
