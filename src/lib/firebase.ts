import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyALWsp7GcDimShxjDM9WJkRQZ70SYM7hKc",
  authDomain: "dayka-inventory.firebaseapp.com",
  databaseURL: "https://dayka-inventory-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "dayka-inventory",
  storageBucket: "dayka-inventory.firebasestorage.app",
  messagingSenderId: "164455047088",
  appId: "1:164455047088:web:f5ca7e2db3cebcc17ec075",
  measurementId: "G-FS9YXS4CDN"
};

const app = initializeApp(firebaseConfig);
export const rtdb = getDatabase(app);
export const auth = getAuth(app);
