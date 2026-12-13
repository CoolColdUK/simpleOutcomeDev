export default function matchesFpDescriptionQuery(description: string, query: string): boolean {
  const normalize = (value: string): string => value.trim().replace(/\s+/g, ' ').toLowerCase();
  const needle = normalize(query);
  if (needle === '') {
    return true;
  }
  return normalize(description).includes(needle);
}
