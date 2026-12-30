/** Scrolling is animated unless the user asked the system for less motion. */
export const scrollBehavior = (): ScrollBehavior =>
	matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
