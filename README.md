# Blog

Personal blog and newsletter, hosted on GitHub Pages.

## Structure

| File | Purpose |
|---|---|
| `index.html` | Public blog — article list + reader |
| `script.js`  | Blog frontend logic |
| `styles.css` | Main stylesheet |
| `admin.html` | Password-protected admin panel (write your articles here) |
| `admin.js`   | Admin panel logic |
| `admin.css`  | Admin stylesheet |
| `articles.json` | Article data — **this is what gets deployed** |

## How to add an article

1. Open `admin.html` in your browser (locally or via your GitHub Pages URL)
2. Log in with your password (default: `changeme` — change it in `admin.js`)
3. Click **New article**, fill in the form, click **Save**
4. Go to the **Export** section, copy the JSON
5. Paste it into `articles.json` in your repo
6. Commit and push — GitHub Pages will deploy automatically

## Hosting on GitHub Pages

1. Push this repo to GitHub
2. Go to **Settings → Pages → Source: Deploy from a branch → main / root**
3. Your blog will be live at `https://<username>.github.io/<repo>/`

## Changing the password

Open `admin.js` and change the `ADMIN_PASSWORD` constant at the top of the file.

> Note: This is a client-side password check — it keeps casual visitors out, but is not cryptographically secure.
