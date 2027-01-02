---
title: Running your own copy
order: 4
---

# Running your own copy

Memo consists of static files. You can host it on almost any web server without running a separate application server.

Install [Node.js](https://nodejs.org){target="_blank" rel="noopener"} with npm. Then run these commands in a terminal:

```sh
git clone https://github.com/dominikcz/memo.git
cd memo
npm install
npm run build
```

The `build` folder contains the app. The `build/doc` subfolder contains this documentation.

<Steps>

1. **Publish the files under `/memo/`**
   Copy everything in `build`, including hidden files, to the directory served at `https://your-server/memo/`. To use a different path, edit `base-path.js` before building.

2. **Configure your web server**

   - **Apache:** Use the included `.htaccess` file. Enable `mod_rewrite` and set `AllowOverride All` for the directory. If only the documentation returns HTTP 500, check that `.htaccess` can disable `MultiViews`.
   - **IIS:** Use the included `web.config` file and install the [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite){target="_blank" rel="noopener"} module.
   - **Other servers:** Redirect `/memo` to `/memo/`. Use `200.html` as the default document and serve it for unknown paths under `/memo/`. Configure `/memo/doc/` the same way, using its own `200.html`.

3. **Use HTTPS**
   Browsers require a secure connection for offline access, recording, and dictation. You can also use `localhost` for local testing.

</Steps>

Each browser profile stores its own notes. Memo doesn’t send them to your web server.

::: warning Choose a stable address
Browsers keep notes separate for each origin. If you change the domain, port, or protocol (for example, from `http` to `https`), Memo starts empty at the new address. Ask users to make a backup at the old address before the move and import it at the new one.
:::

For details about the code structure and tests, see the [technical documentation](https://github.com/dominikcz/memo/blob/main/TECHNICAL.md){target="_blank" rel="noopener"}.
