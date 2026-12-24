/** Full page load, used when signing in or out so nothing from the previous person's screens stays in memory. */
export const leaveTo = (path: string) => window.location.assign(path);
