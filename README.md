# JobFlow Pro

A job application tracker that runs entirely in your browser. Add applications, drag them across a Kanban board, watch deadlines, and compare offers with South African market pay. No account, no backend, no install.

## Quick start

1. Open `JobFlow.html` (or `index.html`) in any modern browser (Chrome, Edge, Firefox, Safari).
2. Click **Run demo** for a guided tour with sample data.
3. When you are ready, click **Reset** to clear the samples and add your own jobs.

Your data is saved automatically in this browser (localStorage). It stays on your device.

## Features

- **Kanban board** with five columns: Applied, Screening, Interview, Offer, Rejected
- **Drag and drop** cards between columns
- **Deadline alerts**: red for overdue, amber for due within 7 days, countdown badge at 3 days or less
- **Stats**: total applications, interview rate, offer rate, offers vs market pay, and a live pipeline chart
- **Market pay check** for each role (average and top 10%, in rand per month)
- **Card details** with posting link and interview prep topics
- **Tags**: Dream, Ghoster, Scam
- **Export** to CSV, **backup** and **import** as JSON
- **Dark and light themes**, remembered between visits
- **Canvas visuals**: animated dot-grid background and pipeline chart (the background stays still if your system has reduced motion enabled)

## How to use

| Task | How |
| --- | --- |
| Add a job | Fill in the form, then click **Simulate + Add** |
| Move a job | Drag its card to another column |
| See details or delete | Click a card |
| Set a reminder | Pick a **next action date** when adding a job |
| Save a copy | **CSV** for spreadsheets, **Backup** for a full JSON copy |
| Restore a copy | **Import** and choose a Backup JSON file |
| Clear everything | **Reset** (asks for confirmation) |
| Switch theme | **Theme** button |

**About Simulate + Add:** when you add a job, the app randomly simulates a reply (about 30% rejected, 55% interview, 15% offer). It is there for practice and demos. Drag the card to the correct column to match reality.

## The guided tour

**Run demo** starts an 11-step walkthrough on 30 sample jobs. Your own applications are set aside while it runs and restored when it ends. On the last step you can choose **Keep demo data** to continue exploring with the samples.

Keyboard: `→` next, `←` back, `Esc` quit the tour.

## Files

| File | Purpose |
| --- | --- |
| `JobFlow.html` | Everything in one file. Easiest to open or share |
| `index.html` | Same app, ready for hosting (for example Netlify) |
| `style.css`, `java.js` | Separate styles and logic, used by the multi-file version |

The multi-file version needs `index.html`, `style.css` and `java.js` in the same folder.

## Deploying to Netlify

1. Put `index.html` alone in a folder.
2. Go to <https://app.netlify.com/drop> and drag the folder onto the page.
3. Netlify gives you a live link. Rename it under **Site configuration → Change site name**.

To update later, drag the new folder onto the site's **Deploys** tab.

## Customising

Open `java.js` and edit the lists at the top:

- `COMPANIES`, `ROLES`, `REFERRALS`, `TAGS`, `NOTES_TEMPLATES` fill the form dropdowns
- `STATUSES` sets the board columns
- `MARKET_DATA` holds average and top-10% salaries per role (rand per month)
- `PREP_DATA` holds interview prep topics per company
- `DEMO` is the sample data used by the tour

Colours live in the `:root` and `body.light` blocks at the top of `style.css`.

## Privacy

Nothing is sent anywhere. All data lives in your browser's localStorage and in files you choose to export. Clearing your browser data removes it, so use **Backup** now and then.

## Known limits

- Data is per browser and per device. Use Backup and Import to move it.
- Market pay figures are sample estimates, not live data.
- Opening the file from a different folder or browser starts with a fresh, empty tracker (or demo data on first run).
