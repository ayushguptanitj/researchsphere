/** Shared helpers for deriving a country from a harvested listing's free-text location. */

export const UNKNOWN_COUNTRY = "Unknown";

/**
 * Listings store locations as free text ("Cambridge, MA, USA", "Remote",
 * "London, United Kingdom"). The country is the last comma-separated segment,
 * which matches how the conferences page has always filtered by location.
 */
export const getCountryFromLocation = (location?: string | null) => {
  if (!location) return UNKNOWN_COUNTRY;
  const normalized = String(location).trim();
  if (!normalized) return UNKNOWN_COUNTRY;
  const parts = normalized
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : normalized;
};

/**
 * Builds the country dropdown options from the loaded listings: the most common
 * countries first, hiding one-off values when there are enough real options.
 */
export const getCountryOptions = (
  items: Array<{ location?: string | null }>,
  limit = 12,
) => {
  const countryCount = items.reduce<Record<string, number>>(
    (accumulator, item) => {
      const country = getCountryFromLocation(item.location);
      if (!country || country === UNKNOWN_COUNTRY) return accumulator;
      accumulator[country] = (accumulator[country] || 0) + 1;
      return accumulator;
    },
    {},
  );

  const rankedCountries = Object.entries(countryCount).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );

  const majorCountries = rankedCountries.filter(([, count]) => count >= 2);
  const finalCountries =
    majorCountries.length > 0 ? majorCountries : rankedCountries;

  return finalCountries.slice(0, limit).map(([country]) => country);
};
