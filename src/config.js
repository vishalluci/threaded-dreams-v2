/**
 * Central configuration file for Threaded Dreams.
 * All external service configuration is read solely from Vite environment variables.
 * Never hardcode API keys or secrets here.
 */

const env = import.meta.env;

export const REQUIRED_ENV_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_CLOUDINARY_CLOUD_NAME',
  'VITE_CLOUDINARY_UPLOAD_PRESET',
];

const rawValues = {
  VITE_FIREBASE_API_KEY: (env.VITE_FIREBASE_API_KEY || '').trim(),
  VITE_FIREBASE_AUTH_DOMAIN: (env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  VITE_FIREBASE_PROJECT_ID: (env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  VITE_FIREBASE_STORAGE_BUCKET: (env.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
  VITE_FIREBASE_MESSAGING_SENDER_ID: (env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
  VITE_FIREBASE_APP_ID: (env.VITE_FIREBASE_APP_ID || '').trim(),
  VITE_CLOUDINARY_CLOUD_NAME: (env.VITE_CLOUDINARY_CLOUD_NAME || '').trim(),
  VITE_CLOUDINARY_UPLOAD_PRESET: (env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim(),
};

export const firebaseConfig = {
  apiKey: rawValues.VITE_FIREBASE_API_KEY,
  authDomain: rawValues.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: rawValues.VITE_FIREBASE_PROJECT_ID,
  storageBucket: rawValues.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: rawValues.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: rawValues.VITE_FIREBASE_APP_ID,
};

export const cloudinaryConfig = {
  cloudName: rawValues.VITE_CLOUDINARY_CLOUD_NAME,
  uploadPreset: rawValues.VITE_CLOUDINARY_UPLOAD_PRESET,
};

export const missingFirebaseVars = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
].filter((key) => !rawValues[key]);

export const missingCloudinaryVars = [
  'VITE_CLOUDINARY_CLOUD_NAME',
  'VITE_CLOUDINARY_UPLOAD_PRESET',
].filter((key) => !rawValues[key]);

export const missingEnvVars = REQUIRED_ENV_VARS.filter((key) => !rawValues[key]);

export const isFirebaseConfigured = missingFirebaseVars.length === 0;
export const isCloudinaryConfigured = missingCloudinaryVars.length === 0;
export const isAppConfigured = missingEnvVars.length === 0;
