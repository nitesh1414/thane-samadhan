import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

export const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
export const GOOGLE_MAPS_MAP_ID = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || '').trim();

export interface GoogleMapsLibraries {
  maps: google.maps.MapsLibrary;
  marker: google.maps.MarkerLibrary;
  core: google.maps.CoreLibrary;
}

let configured = false;
let loadPromise: Promise<GoogleMapsLibraries> | null = null;
const authFailureListeners = new Set<() => void>();
let authFailed = false;

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

export function onGoogleMapsAuthFailure(cb: () => void): () => void {
  if (authFailed) {
    cb();
    return () => {};
  }
  authFailureListeners.add(cb);
  return () => {
    authFailureListeners.delete(cb);
  };
}

export function loadGoogleMaps(): Promise<GoogleMapsLibraries> {
  if (!GOOGLE_MAPS_API_KEY) {
    return Promise.reject(new Error('MISSING_KEY'));
  }
  if (authFailed) {
    return Promise.reject(new Error('AUTH_FAILURE'));
  }
  if (!configured) {
    const prevHandler = window.gm_authFailure;
    window.gm_authFailure = () => {
      authFailed = true;
      authFailureListeners.forEach((fn) => fn());
      if (typeof prevHandler === 'function') prevHandler();
    };
    setOptions({
      key: GOOGLE_MAPS_API_KEY,
      v: 'weekly',
      region: 'IN',
      ...(GOOGLE_MAPS_MAP_ID ? { mapIds: [GOOGLE_MAPS_MAP_ID] } : {}),
    });
    configured = true;
  }
  if (!loadPromise) {
    loadPromise = Promise.all([
      importLibrary('maps'),
      importLibrary('marker'),
      importLibrary('core'),
    ])
      .then(([maps, marker, core]) => ({ maps, marker, core }))
      .catch((err) => {
        loadPromise = null;
        throw err;
      });
  }
  return loadPromise;
}
