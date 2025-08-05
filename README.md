# Budget App v2

This is a collaborative budget application built with HTML, CSS, JavaScript, and Firebase. It allows two-person households to manage their finances using the zero-based budgeting method.

## Features

- **Zero-Based Budgeting**: Plan every euro's job before you spend it.
- **Collaborative Planning**: Share your budget with a partner and manage your finances together.
- **Real-time Data Sync**: Changes are synced in real-time with Firestore.
- **Google Authentication**: Securely log in with your Google account.
- **Role-based Permissions**: Control who can view or edit your planning.
- **Detailed Dashboard**: Visualize your budget, expenses, and savings with interactive charts.
- **Annual Catch-up**: Rebalance your accounts at the end of the year.

## Getting Started

### Prerequisites

- Node.js and npm installed.
- A Firebase project with Firestore and Authentication enabled.

### Installation

1.  Clone the repository:
    ```sh
    git clone https://github.com/your-username/budget-app-2.git
    cd budget-app-2
    ```

2.  Install the dependencies:
    ```sh
    npm install
    ```

3.  Configure Firebase:
    -   Create a `public/js/firebase-config.js` file with your Firebase project configuration.
    -   Set up your Firestore rules using the `firestore.rules` file in the repository.

4.  Start the server:
    ```sh
    npm start
    ```

The application will be running at `http://localhost:8080`.

## Project Structure

-   `public/`: Contains all the client-side files.
    -   `css/`: Stylesheets.
    -   `js/`: JavaScript files.
        -   `app.js`: Main application logic for the planning page.
        -   `auth.js`: Authentication logic.
        -   `firebase-config.js`: Firebase configuration.
        -   `state.js`: Initial state structure.
        -   `ui.js`: UI rendering logic.
    -   `home.html`: The home page with the list of plannings.
    -   `login.html`: The login page.
    -   `planning.html`: The main planning page.
-   `server.js`: The Express server for routing.
-   `package.json`: Project dependencies and scripts.
-   `firestore.rules`: Firestore security rules.
