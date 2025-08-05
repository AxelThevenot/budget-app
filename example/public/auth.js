// This file handles all client-side authentication logic with Firebase and Google Identity Services.

// 1. Handle the credential response from Google Sign-In
function handleCredentialResponse(response) {
    const idToken = response.credential;
    const credential = firebase.auth.GoogleAuthProvider.credential(idToken);

    auth.signInWithCredential(credential)
        .then((result) => {
            // On successful sign-in, redirect to the home page.
            window.location.href = '/home';
        })
        .catch((error) => {
            console.error("Firebase authentication error:", error);
            alert("Connexion impossible. Veuillez réessayer.");
        });
}

// 2. Check authentication state on protected pages
function checkAuthState() {
    auth.onAuthStateChanged(user => {
        if (!user) {
            // If no user is signed in, and we are not on the login page, redirect to login.
            if (window.location.pathname !== '/login.html' && window.location.pathname !== '/login') {
                console.log("User not authenticated, redirecting to login.");
                window.location.href = '/login';
            }
        }
    });
}

// 3. Handle sign-out
function signOut() {
    auth.signOut()
        .then(() => {
            // On successful sign-out, redirect to the login page.
            console.log("User signed out.");
            window.location.href = '/login';
        })
        .catch((error) => {
            console.error("Sign-out error:", error);
        });
}

// Run the auth check on every page load (except login, which has its own logic)
if (window.location.pathname !== '/login.html' && window.location.pathname !== '/login') {
    checkAuthState();
}
