/**
 * Leadnator mobile — app config.
 *
 * This replaces a .env file: values mirror the web frontend's .env
 * (frontend/.env). Update here to point the app at a different backend.
 */

export const config = {
  // Backend REST API base (same as web VITE_API_URL).
  API_BASE_URL: 'https://api.leadnator.com/api',
  // For local backend, use: 'http://10.0.2.2:8080/api' (Android emulator -> host)

  FB_API_VERSION: 'v25.0',
  FB_APP_ID: '925493953121496',
  WA_FB_CONFIG_ID: '1237862814948956',
  INSTAGRAM_REDIRECT_URI: 'https://app.leadnator.com/',
  GOOGLE_PLACE_APIKEY: 'AIzaSyBQNvf19m47XPrvwByhKcUnaBaienlDdF8',
};

export const API_BASE_URL = config.API_BASE_URL;

export default config;
