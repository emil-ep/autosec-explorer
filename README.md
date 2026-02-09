<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# AutoSec Explorer (Sparkworks)

**AutoSec Explorer** is an autonomous web security exploration and testing system powered by Google Gemini. It navigates complex web applications, discovers hidden endpoints, and identifies security vulnerabilities behind authentication layers.

## Key Features
- **Autonomous Crawling:** Intelligent discovery of application routes using Playwright.
- **AI Analysis:** Leverages Gemini to evaluate risk scores and identify potential vulnerabilities like IDOR, XSS, and unauthenticated API access.
- **Dynamic Visualizations:** Real-time attack surface mapping using interactive D3.js network graphs.
- **Professional Reporting:** Generates downloadable PDF reports with detailed findings and remediation advice.

## Prerequisites
- **Node.js** (v18 or later)
- **npm** (comes with Node.js)
- **Google Gemini API Key** (from [AI Studio](https://aistudio.google.com/))

## Setup & Installation

1. **Clone the Repository** (or download the source).
2. **Install Dependencies:**
   Run the following in the root directory:
   ```bash
   npm install
   cd server && npm install
   ```
3. **Configure Environment Variables:**
   - Create a `.env` file in the `server/` directory:
     ```env
     API_KEY=your_gemini_api_key_here
     ```
   - (Optional) Create a `.env.local` in the root directory for the frontend if needed.
4. **Initialize Database:**
   In the `server/` directory, run:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

## Running the Application

You need to run both the frontend and the backend simultaneously:

1. **Start the Backend:**
   ```bash
   cd server
   npm run dev
   ```
   *The server will run on `http://localhost:3000`.*

2. **Start the Frontend:**
   ```bash
   # In the root directory
   npm run dev
   ```
   *The UI will usually be available at `http://localhost:5173`.*

## Usage & Required Inputs

Once the application is running, enter the following details in the **Target Configuration** panel:

- **Target URL:** The base URL of the application you want to scan (e.g., `http://localhost:4000`).
- **Username & Password:** Provide credentials if the application has a login page. AutoSec Explorer will use these to perform an authenticated crawl.
- **Initialize Mission:** Click this button to start the autonomous agent.

### Workflow
1. **Authenticating:** The agent logs into the target app.
2. **Exploring:** The agent crawls and maps all reachable pages.
3. **Analyzing:** Gemini analyzes each endpoint for security risks.
4. **Finished:** Once complete, click **DOWNLOAD REPORT** to get your PDF security findings.

---
*Authorized Security Testing Only.*
