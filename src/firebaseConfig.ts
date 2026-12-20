// src/firebaseConfig.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDwCtjWMOQmvS7NDvCwtzg-K4VjNR_-_jQ",
  authDomain: "mibodegaapp-eb2f2.firebaseapp.com",
  projectId: "mibodegaapp-eb2f2",
  storageBucket: "mibodegaapp-eb2f2.firebasestorage.app",
  messagingSenderId: "693377181993",
  appId: "1:693377181993:web:e927aa5332ac49493d6f38",
  measurementId: "G-5JCD2BHEM6",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);

let authInstance: Auth;
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  authInstance = getAuth(app);
}

export const auth = authInstance;
