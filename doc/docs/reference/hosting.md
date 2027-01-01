---
title: Running your own copy
order: 4
---

# Running your own copy

Memo is a set of static files with no server side, so almost any web server will do. This page assumes you are comfortable with a command line.

You need [Node.js](https://nodejs.org){target="_blank" rel="noopener"} with npm.

```sh
git clone https://github.com/dominikcz/memo.git
cd memo
npm install
npm run build
```

The result is in the `build` folder: the app, and this documentation in `build/doc`.

<Steps>

1. **Publish the files under `/memo/`**
   Copy the contents of `build`, hidden files included, so that they are available at `https://your-server/memo/`. To use another path, change `base-path.js` before building.

2. **Check the server**
   The build already has the settings: `.htaccess` for Apache (with `mod_rewrite` on and `AllowOverride All` for the folder) and `web.config` for IIS (with the [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite){target="_blank" rel="noopener"} module). If the documentation alone answers with error 500, the server does not let `.htaccess` switch `MultiViews` off: allow it with `AllowOverride All`. On another server, redirect `/memo` to `/memo/`, make `200.html` the default document, and answer unknown addresses below `/memo/` with it too. Do the same for `/memo/doc/` with the `200.html` there.

3. **Use HTTPS**
   Browsers allow working offline, recording and dictation only on secure addresses. The exception is `localhost`.

</Steps>

Each person who opens your copy has their own notes in their own browser. You do not get to see them.

::: warning Choose the address for good
A browser keeps notes separately for each address. After a change of the domain, or from `http` to `https`, Memo starts empty, and everyone has to move their notes with a backup made at the old address.
:::

The structure of the code, the tests and other details are in the [technical documentation](https://github.com/dominikcz/memo/blob/main/TECHNICAL.md){target="_blank" rel="noopener"}.
