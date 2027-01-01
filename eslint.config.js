import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, globalIgnores, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	// The documentation is a package of its own, with its own style; the Android project is Java;
	// _dbg has local notes and drafts, kept out of Git.
	globalIgnores(['doc/', 'android/', '_dbg/']),
	js.configs.recommended,
	ts.configs.recommendedTypeChecked,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: {
			parserOptions: { projectService: true },
			globals: { ...globals.browser, ...globals.node }
		},
		rules: {
			// typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
			// see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		// The app works with any platform, as long as it asks for its services.
		files: ['src/**/*.{ts,svelte}'],
		ignores: ['src/lib/platform/**', 'src/hooks.client.ts', 'src/**/*.spec.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: [
								'**/platform/*',
								'!**/platform/registry.ts',
								'!**/platform/types.ts',
								'**/storage/{db,notes,attachments}.ts'
							],
							message: 'Use platform() from platform/registry.ts.'
						}
					]
				}
			]
		}
	},
	{
		// Another platform replaces these files, so nothing of how the app works may depend on them.
		files: ['src/lib/platform/**'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: ['**/state/**', '**/components/**', '**/editor/**'],
							message: 'The platform is used by the app, not the other way round.'
						}
					]
				}
			]
		}
	},
	{
		// Override or add rule settings here, such as:
		// 'svelte/button-has-type': 'error'
		rules: {}
	}
);
