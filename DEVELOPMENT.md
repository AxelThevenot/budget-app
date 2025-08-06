# Development & Deployment Guide

This document provides a comprehensive, step-by-step guide to setting up the Budget App project for local development and deploying it to Google Cloud Run.

## Table of Contents

1.  [Prerequisites](#1-prerequisites)
2.  [Step 1: Firebase Project Setup](#2-step-1-firebase-project-setup)
3.  [Step 2: Google OAuth Configuration](#3-step-2-google-oauth-configuration)
4.  [Step 3: Application Configuration](#4-step-3-application-configuration)
5.  [Step 4: Firestore Security Rules](#5-step-4-firestore-security-rules)
6.  [Step 5: Local Development](#6-step-5-local-development)
7.  [Step 6: Deployment to Google Cloud Run](#7-step-6-deployment-to-google-cloud-run)

---

### 1. Prerequisites

Before you begin, ensure you have the following installed and configured:

-   **Node.js:** Version 18 or higher.
-   **Google Cloud SDK:** The `gcloud` command-line tool. [Installation Guide](https://cloud.google.com/sdk/docs/install).
-   **Firebase CLI:** The `firebase` command-line tool. Install it via npm:
    ```bash
    npm install -g firebase-tools
    ```
-   **A Google Cloud Project:** If you don't have one, create one in the [Google Cloud Console](https://console.cloud.google.com/).

---

### 2. Step 1: Firebase Project Setup

1.  **Go to the Firebase Console:** [https://console.firebase.google.com/](https://console.firebase.google.com/)
2.  **Create a Firebase Project:** Click "Add project" and link it to your existing Google Cloud Project.
3.  **Create a Web App:**
    -   In your project's dashboard, click the Web icon (`</>`) to add a new web app.
    -   Give it a nickname (e.g., "Budget App Web").
    -   Click "Register app". Firebase will provide you with a `firebaseConfig` object. **Keep this page open; you will need these credentials in Step 3.**
4.  **Enable Authentication:**
    -   In the left-hand menu, go to **Build > Authentication**.
    -   Click "Get started".
    -   Under the "Sign-in method" tab, select **Google** from the list of providers.
    -   Enable the Google provider and provide a project support email.
    -   Click "Save".
5.  **Enable Firestore Database:**
    -   In the left-hand menu, go to **Build > Firestore Database**.
    -   Click "Create database".
    -   Choose **Start in production mode**.
    -   Select a location for your database (e.g., `europe-west`).
    -   Click "Enable".

---

### 3. Step 2: Google OAuth Configuration

For Google Sign-In to work, you must create an OAuth Client ID and authorize the domains where your app will run (both locally and in production).

1.  **Navigate to the Credentials Page:**
    -   Go to the [Google Cloud Console API & Services Credentials page](https://console.cloud.google.com/apis/credentials).
    -   Ensure your project is selected in the top navigation bar.
2.  **Create OAuth Client ID:**
    -   Click **+ CREATE CREDENTIALS** and select **OAuth client ID**.
    -   For **Application type**, select **Web application**.
    -   Give it a name (e.g., "Budget App Web Client").
3.  **Configure Authorized Origins and Redirect URIs:**
    -   Under **Authorized JavaScript origins**, add the following URIs:
        -   `http://localhost:8080` (for local development)
    -   Under **Authorized redirect URIs**, add the following URIs:
        -   `http://localhost:8080` (for local development)
    -   **Important:** You will need to add your Cloud Run URL here after your first deployment.
4.  **Save and Get Credentials:**
    -   Click **Create**. A dialog will appear with your **Client ID**.
    -   Copy this **Client ID**. You will need it for the next step.

---

### 4. Step 3: Application Configuration

1.  **Update Google Client ID:**
    -   Open the file `public/login.html`.
    -   Find the `div` with the ID `g_id_onload`.
    -   Replace `"306069274442-2oajbfatrlrce1mnomovd3pctpvbo3lh.apps.googleusercontent.com"` with the **Client ID** you obtained in the previous step.

2.  **Create Firebase Config File:**
    -   In the `public/js/` directory, you will find a file named `firebase-config.js.example`.
    -   Make a copy of this file and rename it to `firebase-config.js`.
    -   Open the new `firebase-config.js` and replace the placeholder values with the actual `firebaseConfig` object you got when creating your web app in Firebase (Step 1.3).
    -   **CRITICAL:** The `firebase-config.js` file is listed in `.gitignore`. **Never commit this file to version control.**

---

### 5. Step 4: Firestore Security Rules

The security rules in `firestore.rules` are essential for protecting your data. You need to deploy them to your Firebase project.

1.  **Login to Firebase:**
    ```bash
    firebase login
    ```
2.  **Select Your Project:**
    ```bash
    firebase use YOUR_PROJECT_ID
    ```
3.  **Deploy the Rules:**
    From the root of the project directory, run:
    ```bash
    firebase deploy --only firestore:rules
    ```

---

### 6. Step 5: Local Development

1.  **Install Dependencies:**
    ```bash
    npm install
    ```
2.  **Start the Server:**
    ```bash
    npm start
    ```
3.  **Access the Application:**
    Open your browser and navigate to `http://localhost:8080`. You should be redirected to the login page.

---

### 7. Step 6: Deployment to Google Cloud Run

Before running the deployment, ensure you have created the `public/js/firebase-config.js` file as described in Step 3. This file is required for the application to run.

1.  **Configure the Deployment Script:**
    -   Open the `deploy.sh` script.
    -   Replace the placeholder values for `PROJECT_ID`, `SERVICE_NAME`, and `REGION` with your actual Google Cloud project details.
2.  **Run the Script:**
    Make sure you are authenticated with the gcloud CLI (`gcloud auth login`), then run:
    ```bash
    ./deploy.sh
    ```
    The script will build the Docker container, push it to Google Container Registry, and deploy it to Cloud Run.
3.  **Update OAuth Authorized Domains (Post-Deployment):**
    -   After the deployment script finishes, it will output the URL of your service.
    -   Go back to your [Google OAuth Client ID configuration page](https://console.cloud.google.com/apis/credentials).
    -   Add the new service URL (e.g., `https://your-service-name-....run.app`) to both the **Authorized JavaScript origins** and **Authorized redirect URIs**.
    -   Click **Save**.

Your application is now fully deployed and configured.
