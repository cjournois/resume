declare module 'vite/client' {
	interface ImportMetaEnv {
		readonly VITE_SITE_URL?: string;
	}
}

export {};
