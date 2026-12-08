declare module 'virtual:resume-locales' {
	export const RESUME_LOCALES: readonly string[];
	export const RESUME_VIEWS: Readonly<Record<string, readonly { readonly id: string; readonly label: string }[]>>;
}
