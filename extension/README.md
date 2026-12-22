# Support Desk Companion (Browser Extension)

A lightweight **Manifest V3** browser extension for Chrome and Edge that lives in your browser's Side Panel so non-technical users can submit support tickets from any tab in seconds.

## What It Does

- **1-click Screenshot Capture**: Snap the active browser tab directly inside the side panel and attach it to your ticket automatically.
- **1-click Page Link**: Attach the current page title and URL with a single click—no copy-pasting needed.
- **Live Open-Ticket Badge**: Shows your open ticket count on the toolbar icon and refreshes quietly every 5 minutes.
- **Instant Jump to Full App**: Click any ticket in your side panel to open it in the full Support Desk web app.

## Install Locally in 30 Seconds (Chrome / Edge)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select this `extension/` folder.
4. Pin **Support Desk Companion** to your toolbar and click its icon to open the Side Panel.

By default it connects to `http://localhost:4000`, and you can change the **Support Desk URL** on the sign-in screen to point at any hosted deployment.
