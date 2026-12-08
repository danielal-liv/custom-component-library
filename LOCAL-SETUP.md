# Run the gallery on your own computer

These steps are written so you can hand them to Claude Code ("follow LOCAL-SETUP.md"). Nothing here needs admin rights or a separate database install. Don't use `sudo` for any of it.

The working version is on the **`blitz-hosted`** branch, not `main`.

## 1. Get the code

```bash
git clone -b blitz-hosted https://github.com/danielal-liv/custom-component-library.git
cd custom-component-library
```

To just look, you don't need a GitHub account (the repo is public). You only need one to save changes back to this copy (see step 5).

## 2. Make sure Node.js 20 or newer is installed

```bash
node -v
```

If that fails or shows a version below 20, install Node without admin rights:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
```

```bash
. "$HOME/.nvm/nvm.sh" && nvm install 20
```

## 3. Install

Run these two installs: one in the main folder, one in `local/`.

**On the Wix VPN:**

```bash
npm ci
```

```bash
cd local && npm install --registry=https://npm.dev.wixpress.com/ && cd ..
```

**Off the VPN** (you'll see `ENOTFOUND npm.dev.wixpress.com` if you use the VPN commands):

```bash
npm install --no-package-lock --registry=https://registry.npmjs.org/
```

```bash
cd local && npm install --registry=https://registry.npmjs.org/ && cd ..
```

If you're on the VPN and the public registry fails with an SSL or certificate error, use the VPN commands instead, and the other way round.

## 4. Start it

```bash
cd local && npm start
```

Leave it running and open **http://localhost:3000**. It builds the site, starts a built-in database (kept in `local/data/`, never uploaded) and signs you in locally, so there's no Google sign-in.

- The first run copies the site-made components from `site-components/` into the database. Later runs keep whatever you changed.
- After you change code in `site/`, stop it (Ctrl+C) and run `npm start` again to see the change.
- `REVIEW=1 npm start` shows the team's review view (statuses, notes) instead of the public showcase.
- If a port is busy: `PORT=3001 npm start` or `DB_PORT=5434 npm start`.
- To start over with a clean database, stop it and delete the `local/data` folder.

## 5. Saving your changes back to the shared copy (optional)

This needs a GitHub account and an invite from the copy's owner (danielal-liv). After accepting the invite:

```bash
git add -A && git commit -m "Describe your change" && git push origin blitz-hosted
```

Run `npm run typecheck` before you save. This copy is separate from the original library (GuyDWix/custom-component-library), so nothing you push here changes the original.
