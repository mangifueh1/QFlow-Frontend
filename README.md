# QFlow Customer Side — Environment & URL Configuration

This project uses a centralized configuration file ([`config.js`](config.js)) to manage all backend API and dashboard URLs across **development** and **production** environments.

---

## How Automatic Environment Switching Works

In [`config.js`](config.js), `QFLOW_URLS` (also aliased as `QFLOW_CONFIG`) checks `window.location.hostname` at runtime:

- **Development (`localhost` or `127.0.0.1`)**: Automatically uses your local development URLs.
- **Production (any other domain, e.g. `qflow.cm`)**: Automatically uses your production URLs.

You do **not** need to manually edit HTML/JS files or run a build step when pushing to production—the switch happens automatically based on where the site is hosted.

---

## Configured URLs

| Setting | Development (`localhost` / `127.0.0.1`) | Production (deployed domain) |
| :--- | :--- | :--- |
| `apiBaseUrl` | `http://localhost:3000/api/v1` | `https://api.qflow.cm/api/v1` |
| `dashboardUrl` | `http://localhost:5173/dashboard` | `https://dashboard.qflow.cm` |

---

## How to Change Your Production (or Local) URLs

1. Open [`config.js`](config.js).
2. Update the URLs inside `QFLOW_URLS`:
   - **`apiBaseUrl`**: Change `"https://api.qflow.cm/api/v1"` to your production backend API URL (or `"http://localhost:3000/api/v1"` if your local backend runs on a different port).
   - **`dashboardUrl`**: Change `"https://dashboard.qflow.cm"` to your production dashboard URL (or `"http://localhost:5173/dashboard"` if your local dashboard runs on a different port).
3. Save and deploy. All pages and scripts that read `window.QFLOW_URLS` (or `window.QFLOW_CONFIG`) will immediately use the updated URLs.

---

## Usage in Code

Pages include [`config.js`](config.js) before page-specific scripts, and scripts reference:

```js
const api = window.QFLOW_URLS.apiBaseUrl;
const dashboard = window.QFLOW_URLS.dashboardUrl;
```
