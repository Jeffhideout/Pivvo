import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDti0eXKhVIK8VMRKaqNk8gk5Yff_Bn2Ac",
  authDomain: "pivvo-d8371.firebaseapp.com",
  projectId: "pivvo-d8371",
  storageBucket: "pivvo-d8371.firebasestorage.app",
  messagingSenderId: "996051944716",
  appId: "1:996051944716:web:e16916dc6116c29d723529",
  databaseURL: "https://pivvo-d8371-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
export const firestore = getFirestore(app);