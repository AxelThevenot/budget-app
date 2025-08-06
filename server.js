const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 8080;

// Serve static files from the 'public' directory using an absolute path
app.use(express.static(path.join(__dirname, 'public')));

// --- Application Routes ---

// Redirect root to /login as a default behavior
app.get('/', (req, res) => {
    res.redirect('/login');
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/home', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'home.html'));
});

// The /planning route and specific /planning/:id routes should serve the same file
app.get('/planning/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'planning.html'));
});

// --- Catch-all Route ---
// This must be the last route. It ensures that any request that doesn't match a static file
// or a defined route will be redirected to the login page. This is the key to fixing the error.
app.get('*', (req, res) => {
    res.redirect('/login');
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});