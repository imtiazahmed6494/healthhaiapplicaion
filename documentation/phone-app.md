# Phone app layout

The same React app serves computers, tablets and phones. Below 1024 pixels wide (Tailwind's `lg`) it
behaves like a phone app. From 1024 pixels it keeps the sidebar layout.

## On phones and tablets

- A bottom bar holds Home, Records, Reminders, Doctors and More. More lists every other page and
  Log out.
- A top bar shows the page title, with a back button on pages that are not in the bottom bar.
  `frontend/src/components/layout/screens.js` describes every page. **A new page inside `AppLayout`
  must be added to `SCREENS` there.**
- Forms for health records and reminders open as a full screen. `useHistoryState` puts the open form in the
  browser history, so the phone's back button closes the form instead of leaving the page.

## Installing

`frontend/public/manifest.webmanifest` gives the app its name, icon and full-screen window.

Browsers only offer full installation over https or on `localhost`. An address such as
`http://192.168.0.105:5173` is neither, so Chrome on Android adds a shortcut that opens in the browser.
Publishing the app on an https address removes this limit. The More page then shows an **Install app**
button in browsers that support it. On an iPhone, use Share, then Add to Home Screen.

## Decision: no offline mode

There is no service worker, and nothing is saved for offline use. Health records should not stay in
a phone's cache after logging out, and current browsers do not need a service worker to install an app.
The app therefore needs a connection to its server.
