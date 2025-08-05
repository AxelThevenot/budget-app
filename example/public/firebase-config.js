// IMPORTANT: Replace with your project's Firebase configuration

const firebaseConfig = {
    apiKey: "AIzaSyAL-6AmeYmKSuwJnYgIFXENstKik3Ey8hw",
    authDomain: "budget-app-athe.firebaseapp.com",
    projectId: "budget-app-athe",
    storageBucket: "budget-app-athe.firebasestorage.app",
    messagingSenderId: "306069274442",
    appId: "1:306069274442:web:6c0bae2149cfaa38540bb3",
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const db = firebase.firestore();
const auth = firebase.auth();
