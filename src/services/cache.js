/**
 * Generates appropriate Cache-Control headers based on asset privacy and versioning.
 */
function getCacheHeaders(isPrivate, isImmutable = false) {
  if (isPrivate) {
    // Private assets: Never cache, always re-validate
    return 'private, no-store, no-cache, must-revalidate';
  }

  if (isImmutable) {
    // Versioned assets: Cache at edge and browser for 1 year
    return 'public, max-age=31536000, immutable';
  }

  // Public Mutable assets: Cache at edge for 1 hour, browser for 1 min
  return 'public, s-maxage=3600, max-age=60';
}

module.exports = { getCacheHeaders };