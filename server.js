const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 8080;

// Serve static files from the 'public' directory
app.use(express.static('public'));

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/home', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'home.html'));
});

app.get('/planning', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'planning.html'));
});

app.get('/planning/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'planning.html'));
});

// Redirect root to /login as a default behavior
app.get('/', (req, res) => {
    res.redirect('/login');
});

// A catch-all for any other route to redirect to login, preventing errors
app.get('*', (req, res) => {
    res.redirect('/login');
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});