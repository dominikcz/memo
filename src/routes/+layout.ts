// Everything on screen depends on data and settings stored on the device, so there is nothing to
// render at build time: the only page of the build is the fallback, `200.html`.
export const prerender = false;
export const ssr = false;
export const trailingSlash = 'always';
