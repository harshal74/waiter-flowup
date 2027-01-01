/**
 * Cross-platform directions helper.
 *
 * Platform behaviour:
 *  • Android — intent:// URI that opens Google Maps directly into turn-by-turn
 *    navigation; falls back to the web URL if Google Maps is not installed.
 *  • iOS / iPadOS — two separate URLs are produced (Google Maps + Apple Maps);
 *    the caller shows a choice modal and handles the app-launch / fallback logic.
 *  • Desktop — standard Google Maps web URL, opened in a new tab.
 *
 * iPadOS 13+ reports "Macintosh" as its platform; we detect it via maxTouchPoints.
 * Coordinates are always `${lat},${lng}` (latitude first); 0,0 and out-of-range
 * values fall back to the address text.
 */

export interface MapsTarget {
  latitude?: number | string | null;
  longitude?: number | string | null;
  name?: string | null;
  address?: string | null;
}

export type Platform = 'android' | 'ios' | 'desktop';

export interface DirectionsLink {
  platform: Platform;
  href: string;
  /** true only for desktop web links that should open in a new tab */
  newTab: boolean;
}

/** On iOS two options are offered; the caller renders the choice UI. */
export interface IosDirectionsOptions {
  platform: 'ios';
  /** comgooglemaps:// scheme for the Google Maps app. */
  googleMapsScheme: string;
  /** https:// fallback shown in the browser if Google Maps is not installed. */
  googleMapsFallback: string;
  /** maps:// scheme for the Apple Maps app. */
  appleMapsScheme: string;
  /** https://maps.apple.com fallback in case Apple Maps is somehow removed. */
  appleMapsFallback: string;
}

function parseCoords(
  latitude: MapsTarget['latitude'],
  longitude: MapsTarget['longitude'],
): string | null {
  const toNum = (v: unknown) =>
    v === null || v === undefined || v === '' ? NaN : Number(v);
  const lat = toNum(latitude);
  const lng = toNum(longitude);
  const ok =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0);
  return ok ? `${lat},${lng}` : null;
}

function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'android';
  const isIpadOs =
    /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || isIpadOs) return 'ios';
  return 'desktop';
}

/**
 * Build directions info for Android or Desktop.
 * For iOS use `buildIosOptions` instead and show a choice modal.
 */
export function buildDirectionsLink(
  target: MapsTarget,
): DirectionsLink | null {
  const coords = parseCoords(target.latitude, target.longitude);
  const text = [target.name, target.address]
    .map((s) => (s || '').trim())
    .filter(Boolean)
    .join(', ');
  if (!coords && !text) return null;

  const dest = coords ?? encodeURIComponent(text);
  const webUrl =
    `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;

  const platform = detectPlatform();

  if (platform === 'android') {
    // intent:// opens Google Maps app directly; browser_fallback_url handles missing app.
    const intentUrl =
      `intent://maps.google.com/maps?daddr=${dest}&directionsmode=driving` +
      `#Intent;scheme=https;package=com.google.android.apps.maps` +
      `;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
    return { platform: 'android', href: intentUrl, newTab: false };
  }

  if (platform === 'ios') {
    // Caller must use buildIosOptions and show the choice modal.
    // Returning null forces callers to handle iOS separately.
    return null;
  }

  // Desktop
  return { platform: 'desktop', href: webUrl, newTab: true };
}

/**
 * iOS-specific: returns both Google Maps and Apple Maps scheme + fallback URLs
 * so the caller can show a choice sheet and handle the 1500 ms fallback timer.
 */
export function buildIosOptions(target: MapsTarget): IosDirectionsOptions | null {
  const coords = parseCoords(target.latitude, target.longitude);
  const text = [target.name, target.address]
    .map((s) => (s || '').trim())
    .filter(Boolean)
    .join(', ');
  if (!coords && !text) return null;

  const dest = coords ?? encodeURIComponent(text);
  const webUrl =
    `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;

  return {
    platform: 'ios',
    googleMapsScheme: `comgooglemaps://?daddr=${dest}&directionsmode=driving`,
    googleMapsFallback: webUrl,
    appleMapsScheme: `maps://?daddr=${dest}&dirflg=d`,
    appleMapsFallback: `https://maps.apple.com/?daddr=${dest}&dirflg=d`,
  };
}

/** Returns the current platform without building a full URL. */
export { detectPlatform };

/** Convenience: returns only the href (Android / Desktop) or null (iOS / no data). */
export function buildDirectionsUrl(target: MapsTarget): string | null {
  return buildDirectionsLink(target)?.href ?? null;
}
