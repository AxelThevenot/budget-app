const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 8080;

// Serve static files from the 'public' directory
app.use(express.static('public'));

// For any route, send the corresponding html file or index.html for the root
// This simple setup supports the multi-page app structure where each page
// handles its own logic, including authentication checks on the client-side.
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/home', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'home.html'));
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
  console.log('Serving static files and handling client-side routing.');
});
