/// <reference types="vite/client" />

declare module 'vite/client' {
	interface ImportMetaEnv {
		readonly VITE_SITE_URL?: string;
		readonly VITE_API_BASE_URL?: string;
		readonly VITE_API_PATH?: string;
		readonly VITE_API_REPO_URL?: string;
	}
}

export {};
