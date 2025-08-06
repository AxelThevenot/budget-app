# Budget App v4.0 (Cloud & Collaborative)

A collaborative, real-time budgeting application designed for a two-person household. This tool is built on the **zero-based budgeting** methodology, empowering users to give every euro a mission before it's spent.

Powered by Firebase, the application provides a seamless, real-time collaborative experience for proactive financial planning.

## Core Features

-   **Collaborative Planning:** Manage your household finances together in real-time. Each "planning" is a self-contained budget for a specific year.
-   **Role-Based Access:** Share your planning with a partner using `Owner`, `Editor`, or `Viewer` roles to control permissions.
-   **Zero-Based Budgeting:** Plan every euro of income to an expense or savings category. The "Left to Allocate" indicator guides you to a balanced budget of zero.
-   **Smart Financial Splitting:** Automatically split expenses based on predefined rules:
    -   **Personnel P1 / P2:** Assigns the full cost to one person.
    -   **EGAL:** Splits the cost 50/50.
    -   **PRORATA:** Dynamically splits the cost based on each person's share of the total household income.
-   **Interactive Dashboard:** Visualize your finances with dynamic charts and a detailed breakdown of your budget vs. actual spending.
-   **Account Management:** Track real-world bank account balances and perform an annual "catch-up" to rebalance funds between personal and shared pots.

## Tech Stack

-   **Backend:** Node.js with Express
-   **Frontend:** Vanilla JavaScript (ES6 Modules), HTML5, CSS3
-   **Database & Auth:** Google Firebase (Firestore, Firebase Authentication with Google Sign-In)
-   **Deployment:** Google Cloud Run via Docker

## Getting Started

### Prerequisites

-   Node.js (v18 or higher)
-   A Google Firebase project
-   Google Cloud SDK (`gcloud` CLI) installed and authenticated

### Local Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/your-username/budget-app-2.git
    cd budget-app-2
    ```

2.  **Configure the application:**
    This project requires a Firebase project and a Google OAuth Client ID. For a complete A-to-Z guide on setting up your environment, please refer to the **[DEVELOPMENT.md](DEVELOPMENT.md)** file.

3.  **Install dependencies:**
    ```bash
    npm install
    ```

4.  **Run the server:**
    ```bash
    npm start
    ```

    The application will be available at `http://localhost:8080`.

## Deployment

This application is designed for easy deployment to **Google Cloud Run**. A `Dockerfile` and a deployment script are included.

To deploy the application, configure the `deploy.sh` script with your Google Cloud project details and run it:

```bash
./deploy.sh
```

For detailed instructions, see the **[DEVELOPMENT.md](DEVELOPMENT.md)** file.