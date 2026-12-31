/**
 * Settings of Apache and IIS for hosting the build. Its only page is the fallback, so the
 * server has to use it as the default document and answer with it every address that is no
 * file, such as `settings/` or `note/<id>/`.
 *
 * They are written into the finished build and not kept in `static/`: servers refuse to send
 * these files, and the service worker would fail while trying to keep them for offline use.
 */
import { writeFile } from 'node:fs/promises';
import type { Adapter } from '@sveltejs/kit';

/** A missing file of the app, under `_app/`, is left to be reported as missing. */
const htaccess = (base: string, fallback: string) => `# Written by the build.
DirectoryIndex ${fallback}
AddType application/manifest+json .webmanifest

RewriteEngine On
RewriteBase ${base}/
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule !^_app/ ${fallback} [L]
`;

/** Relative addresses, so it works in whatever folder it is put. */
const webConfig = (fallback: string) => `<?xml version="1.0" encoding="utf-8"?>
<!-- Written by the build. Needs the URL Rewrite module of IIS. -->
<configuration>
	<system.webServer>
		<staticContent>
			<remove fileExtension=".webmanifest" />
			<mimeMap fileExtension=".webmanifest" mimeType="application/manifest+json" />
		</staticContent>
		<defaultDocument>
			<files>
				<clear />
				<add value="${fallback}" />
			</files>
		</defaultDocument>
		<rewrite>
			<rules>
				<rule name="Memo history mode" stopProcessing="true">
					<match url="^_app/" negate="true" />
					<conditions>
						<add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
						<add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
					</conditions>
					<action type="Rewrite" url="${fallback}" />
				</rule>
			</rules>
		</rewrite>
	</system.webServer>
</configuration>
`;

/** `adapter` followed by writing `.htaccess` and `web.config` into its output folder. */
export const withServerRules = (
	adapter: Adapter,
	{ base, out, fallback }: { base: string; out: string; fallback: string }
): Adapter => ({
	...adapter,
	async adapt(builder) {
		await adapter.adapt(builder);
		await writeFile(`${out}/.htaccess`, htaccess(base, fallback));
		await writeFile(`${out}/web.config`, webConfig(fallback));
	}
});
