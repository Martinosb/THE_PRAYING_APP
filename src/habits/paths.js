// Whole path segments only: "/prayer" is not inside "/pray".
export function isWithin(pathname, path) {
  return pathname === path || pathname.startsWith(path + "/");
}
