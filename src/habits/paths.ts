// Whole path segments only: "/prayer" is not inside "/pray".
export function isWithin(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(path + "/");
}
