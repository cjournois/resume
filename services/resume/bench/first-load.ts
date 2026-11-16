// Serves a built dist through the production nginx image and conf, then measures a browser's
// first load of the default locale: wire bytes, latency, nginx CPU and peak memory.
// Build first with the production VITE_SITE_URL so the locale pages exist, as `just bench` does.
// Usage: bun bench/first-load.ts [--dist <dir>] [--conf <file>] [--rounds <n>] [--json]
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';

const NGINX_IMAGE = 'nginx:stable-alpine@sha256:901e593c95dc85f5a729f5765516321366ef4ac401821431d408897e95287d0a';
const BROWSER_ACCEPT_ENCODING = 'gzip, deflate, br, zstd';
const LOCALE = 'en';

const { values: args } = parseArgs({
	options: {
		dist: { type: 'string', default: resolve(import.meta.dir, '../dist') },
		conf: { type: 'string', default: resolve(import.meta.dir, '../build/nginx/default.conf') },
		rounds: { type: 'string', default: '50' },
		json: { type: 'boolean', default: false },
	},
});

interface Fetched {
	readonly path: string;
	readonly status: number;
	readonly contentType: string;
	readonly cacheControl: string;
	readonly encoding: string;
	readonly wireBytes: number;
	readonly bodySha: string;
}

function run(cmd: string[]): string {
	const out = Bun.spawnSync(cmd, { stderr: 'pipe' });
	if (out.exitCode !== 0) {
		throw new Error(`${cmd.join(' ')}: ${out.stderr.toString()}`);
	}
	return out.stdout.toString().trim();
}

function cgroup(name: string, file: string): string {
	return run(['docker', 'exec', name, 'cat', `/sys/fs/cgroup/${file}`]);
}

function cpuUsec(name: string): number {
	return Number(/usage_usec (\d+)/.exec(cgroup(name, 'cpu.stat'))?.[1]);
}

async function get(base: string, path: string, acceptEncoding?: string): Promise<Fetched> {
	const headers: Record<string, string> = acceptEncoding ? { 'Accept-Encoding': acceptEncoding } : {};
	const response = await fetch(base + path, { headers, decompress: false });
	const wire = new Uint8Array(await response.arrayBuffer());
	const encoding = response.headers.get('content-encoding') ?? '';
	if (encoding && encoding !== 'gzip') {
		throw new Error(`${path}: unexpected Content-Encoding ${encoding}`);
	}
	const body = encoding === 'gzip' ? gunzipSync(wire) : wire;
	return {
		path,
		status: response.status,
		contentType: response.headers.get('content-type') ?? '',
		cacheControl: response.headers.get('cache-control') ?? '',
		encoding,
		wireBytes: wire.byteLength,
		bodySha: createHash('sha256').update(body).digest('hex').slice(0, 16),
	};
}

async function firstLoadPaths(base: string): Promise<string[]> {
	const html = await (await fetch(`${base}/${LOCALE}`)).text();
	const assets = [...html.matchAll(/(?:src|href)="(\/static\/[^"]+)"/g)].map((m) => m[1]);
	const css = assets.filter((p) => p.endsWith('.css'));
	const fonts: string[] = [];
	for (const sheet of css) {
		const text = await (await fetch(base + sheet)).text();
		fonts.push(...[...text.matchAll(/url\((\/static\/[^)]+\.woff2)\)/g)].map((m) => m[1]));
	}
	return [
		`/${LOCALE}`,
		...assets,
		'/data/masterdata.json',
		`/data/${LOCALE}/resume.json`,
		`/data/${LOCALE}/ui.json`,
		`/data/${LOCALE}/skills-categories.json`,
		...new Set(fonts),
	];
}

const name = `resume-bench-${process.pid}`;
const port = 20000 + (process.pid % 20000);
run([
	'docker',
	'run',
	'-d',
	'--rm',
	'--name',
	name,
	'--memory',
	'32m',
	'--cpuset-cpus',
	'0-3',
	'-p',
	`127.0.0.1:${port}:8080`,
	'-v',
	`${resolve(args.dist)}:/usr/share/nginx/html:ro`,
	'-v',
	`${resolve(args.conf)}:/etc/nginx/conf.d/default.conf:ro`,
	NGINX_IMAGE,
]);

try {
	const base = `http://127.0.0.1:${port}`;
	for (let i = 0; ; i++) {
		try {
			if ((await fetch(`${base}/-/healthcheck`)).ok) {
				break;
			}
		} catch {
			if (i > 50) {
				throw new Error('nginx did not start');
			}
			await Bun.sleep(100);
		}
	}

	const paths = await firstLoadPaths(base);
	const probes = ['/', '/fr', '/unknown/route', '/_pv/en?x=1', '/sitemap.xml', '/robots.txt'];
	const golden: string[] = [];
	const compressed: Fetched[] = [];
	for (const path of [...paths, ...probes]) {
		const plain = await get(base, path);
		const browser = await get(base, path, BROWSER_ACCEPT_ENCODING);
		if (plain.bodySha !== browser.bodySha) {
			throw new Error(`${path}: decoded body differs from the identity body`);
		}
		golden.push([path, plain.status, plain.contentType, plain.cacheControl, plain.wireBytes, plain.bodySha].join(' '));
		if (paths.includes(path)) {
			compressed.push(browser);
		}
	}

	const rounds = Number(args.rounds);
	const cpuBefore = cpuUsec(name);
	const started = Bun.nanoseconds();
	for (let r = 0; r < rounds; r++) {
		await Promise.all(
			paths.map((p) =>
				fetch(base + p, { headers: { 'Accept-Encoding': BROWSER_ACCEPT_ENCODING } }).then((res) => res.arrayBuffer()),
			),
		);
	}
	const elapsedMs = (Bun.nanoseconds() - started) / 1e6;
	const cpuMs = (cpuUsec(name) - cpuBefore) / 1000;

	const result = {
		wireBytes: compressed.reduce((sum, f) => sum + f.wireBytes, 0),
		textWireBytes: compressed.filter((f) => !f.path.endsWith('.woff2')).reduce((sum, f) => sum + f.wireBytes, 0),
		msPerLoad: elapsedMs / rounds,
		cpuMsPerLoad: cpuMs / rounds,
		peakMemBytes: Number(cgroup(name, 'memory.peak')),
		goldenSha: createHash('sha256').update(golden.join('\n')).digest('hex').slice(0, 16),
	};
	const lines = args.json
		? [JSON.stringify(result)]
		: [
				...compressed.map((f) => `${String(f.wireBytes).padStart(8)} ${f.encoding || '-'} ${f.path}`),
				...golden,
				JSON.stringify(result, null, 2),
			];
	process.stdout.write(`${lines.join('\n')}\n`);
} finally {
	run(['docker', 'stop', name]);
}
