/**
 * iOS Maps choice modal — shown on iPhone/iPad when the user taps Navigate.
 *
 * Attempts to open the native app via its URL scheme. If the app is not installed
 * the browser won't navigate away, so we set a 1500 ms timer; if
 * `document.hidden` never becomes true (app didn't open), we redirect to the
 * https:// fallback URL in the browser instead.
 */
import { useEffect, useRef } from 'react';
import type { IosDirectionsOptions } from '../lib/maps';

interface Props {
  options: IosDirectionsOptions;
  onClose: () => void;
}

function tryOpenWithFallback(scheme: string, fallback: string) {
  const timer = setTimeout(() => {
    // App scheme didn't navigate away — open web fallback
    window.location.href = fallback;
  }, 1500);

  const onHide = () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onHide);
  };
  document.addEventListener('visibilitychange', onHide);

  window.location.href = scheme;
}

export default function IosMapsModal({ options, onClose }: Props) {
  const backdropRef = useRef<HTMLDivElement>(null);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      ref={backdropRef}
      onClick={(e) => { if (e.target === backdropRef.current) onClose(); }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 pb-6 px-4"
    >
      <div className="w-full max-w-sm bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-5 pt-5 pb-3">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 text-center">
            Open in Maps
          </p>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-700">
          <button
            className="w-full px-5 py-4 text-left text-sm font-medium text-blue-600 dark:text-blue-400
                       hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-3"
            onClick={() => {
              onClose();
              tryOpenWithFallback(options.googleMapsScheme, options.googleMapsFallback);
            }}
          >
            <span className="text-lg">🗺️</span>
            Open in Google Maps
          </button>

          <button
            className="w-full px-5 py-4 text-left text-sm font-medium text-blue-600 dark:text-blue-400
                       hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-3"
            onClick={() => {
              onClose();
              tryOpenWithFallback(options.appleMapsScheme, options.appleMapsFallback);
            }}
          >
            <span className="text-lg">📍</span>
            Open in Apple Maps
          </button>
        </div>

        <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-700">
          <button
            onClick={onClose}
            className="w-full py-2.5 text-sm font-semibold text-gray-500 dark:text-gray-400
                       hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
