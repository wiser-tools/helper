# Set up keynote-render on a Mac

Run these checks in the installed tool folder. Find it in `helper/TOOLS.md`.

```bash
node --version
node scripts/render.js help
node scripts/render.js check
node scripts/render.js themes
```

Use Node 18 or newer. If Node is missing, check PATH or install Node and open a new shell. The installed tool carries the YAML reader needed for branded decks. It needs no browser.

`check` should report `osascript: true` and `keynote: true`. If osascript is missing, check `osascript -l JavaScript -e 'JSON.stringify(true)'`. If Keynote is missing, install it in Applications and open it once so its themes register. Both Keynote and Keynote Creator Studio are recognized.

`themes` tests Automation permission. Allow the macOS prompt for the app running the helper. If access was denied earlier, enable Keynote for that app in System Settings → Privacy & Security → Automation. A different calling app may need its own grant.

To verify file access, build a deck at a fresh work path using a real spec and installed theme. On a confirmed test edit, compare the archived deck with the original and inspect the changed slide. For package-install stops see `helper/RUNNING.md`.
