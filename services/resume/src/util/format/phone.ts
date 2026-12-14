const FRENCH_MOBILE_OR_LANDLINE = /^\+33(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/;

export function formatPhone(tel: string): string {
	const compact = tel.replace(/[\s.-]/g, '');
	const french = FRENCH_MOBILE_OR_LANDLINE.exec(compact);
	return french ? `+33 ${french.slice(1).join(' ')}` : tel;
}
