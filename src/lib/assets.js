// Files in /public, resolved against the site's base path (needed on GitHub Pages).
export const asset = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
export const MANDALA = asset('mandala.svg')

// Root address of the site, e.g. https://kanavbengani.github.io/chhaya-nilesh
export const siteRoot = () => `${window.location.origin}${import.meta.env.BASE_URL}`.replace(/\/$/, '')
