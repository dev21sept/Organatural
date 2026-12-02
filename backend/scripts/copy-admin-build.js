// Copies the built storefront+admin SPA (organatural-react/dist) into backend/public,
// so app.js can serve it directly. Run via `npm run build:admin` from the backend folder.
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', '..', 'organatural-react', 'dist');
const dest = path.join(__dirname, '..', 'public');

if (!fs.existsSync(src)) {
  console.error(`No build found at ${src}. Run "npm run build" in organatural-react first.`);
  process.exit(1);
}

fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, { recursive: true });
console.log(`Copied admin/storefront build:\n  ${src}\n  -> ${dest}`);
