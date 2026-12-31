/**
 * Settings of Apache and IIS for hosting the build. The only page of the app, and of the
 * documentation, is its fallback, so the server has to use it as the default document and
 * answer with it every address that is no file, such as `settings/` or `note/<id>/`.
 *
 * They are written into the finished build and not kept in `static/`: servers refuse to send
 * these files, and the service worker would fail while trying to keep them for offline use.
 */
import { writeFile } from 'node:fs/promises';
import type { Adapter } from '@sveltejs/kit';

export interface ServerRules {
	/** Address of the folder on the server. */
	base: string;
	fallback: string;
	/** Folder of built files: a missing one is left to be reported as missing. */
	files: string;
	/**
	 * Set for a site inside the app, such as the documentation: its folders hold pages, so
	 * their addresses get the fallback too, and it replaces the rule inherited from the app.
	 */
	inside?: boolean;
}

/**
 * Pages of the documentation share their names with the Markdown files beside them. Where
 * Apache has `MultiViews` on, it answers such an address with “not found” before any rule.
 */
const NO_MULTIVIEWS = 'Options -MultiViews\n\n';

const htaccess = ({ base, fallback, files, inside }: ServerRules) => `# Written by the build.
DirectoryIndex ${fallback}
AddType application/manifest+json .webmanifest

${inside ? NO_MULTIVIEWS : ''}RewriteEngine On
RewriteBase ${base}/
RewriteCond %{REQUEST_FILENAME} !-f
${inside ? '' : 'RewriteCond %{REQUEST_FILENAME} !-d\n'}RewriteRule !^${files}/ ${fallback} [L]
`;

const RULE = 'Memo history mode';

/** Relative addresses, so it works in whatever folder it is put. */
const webConfig = ({ fallback, files, inside }: ServerRules) =>
	`<?xml version="1.0" encoding="utf-8"?>
<!-- Written by the build. Needs the URL Rewrite module of IIS. -->
<configuration>
	<system.webServer>
		<staticContent>
			<remove fileExtension=".webmanifest" />
			<mimeMap fileExtension=".webmanifest" mimeType="application/manifest+json" />
			<remove fileExtension=".md" />
			<mimeMap fileExtension=".md" mimeType="text/markdown; charset=utf-8" />
		</staticContent>
		<defaultDocument>
			<files>
				<clear />
				<add value="${fallback}" />
			</files>
		</defaultDocument>
		<rewrite>
			<rules>
				${inside ? `<remove name="${RULE}" />\n\t\t\t\t` : ''}<rule name="${inside ? `${RULE} inside` : RULE}" stopProcessing="true">
					<match url="^${files}/" negate="true" />
					<conditions>
						<add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />${
							inside
								? ''
								: `
						<add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />`
						}
					</conditions>
					<action type="Rewrite" url="${fallback}" />
				</rule>
			</rules>
		</rewrite>
	</system.webServer>
</configuration>
`;

/** Writes `.htaccess` and `web.config` into the folder `out`. */
export async function writeServerRules(out: string, rules: ServerRules) {
	await writeFile(`${out}/.htaccess`, htaccess(rules));
	await writeFile(`${out}/web.config`, webConfig(rules));
}

/** `adapter` followed by writing the server rules into its output folder. */
export const withServerRules = (adapter: Adapter, out: string, rules: ServerRules): Adapter => ({
	...adapter,
	async adapt(builder) {
		await adapter.adapt(builder);
		await writeServerRules(out, rules);
	}
});
