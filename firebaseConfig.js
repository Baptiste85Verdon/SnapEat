import { initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyDxjHGtnSlTo5kNJdfxKF7A2GprYN6rwLc",
  authDomain: "snapeat-nogoba.firebaseapp.com",
  projectId: "snapeat-nogoba",
  storageBucket: "snapeat-nogoba.firebasestorage.app",
  messagingSenderId: "1020577077651",
  appId: "1:1020577077651:web:1ea8fb9f4f27494085b066",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export default app;
