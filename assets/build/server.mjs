import http from 'node:http';
import process from 'node:process';
import { handler } from './build/handler.js';

const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || '8080');
const shutdownSeconds = Number(process.env.SHUTDOWN_TIMEOUT || '8');
const shutdownTimeoutMs =
	Number.isFinite(shutdownSeconds) && shutdownSeconds > 0 ? shutdownSeconds * 1000 : 8_000;

const SECURITY_HEADERS = {
	'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};

let shuttingDown = false;

const server = http.createServer((req, res) => {
	for (const [header, value] of Object.entries(SECURITY_HEADERS)) {
		if (!res.hasHeader(header)) {
			res.setHeader(header, value);
		}
	}
	req.on('close', () => {
		if (shuttingDown) {
			server.closeIdleConnections();
		}
	});
	handler(req, res, () => {
		res.statusCode = 404;
		res.end();
	});
});

server.listen(port, host, () => {
	console.log(`Listening on http://${host}:${port}`);
});

function shutdown() {
	if (shuttingDown) return;
	shuttingDown = true;
	server.closeIdleConnections();
	server.close(() => {
		process.exit(0);
	});
	setTimeout(() => {
		server.closeAllConnections();
		process.exit(0);
	}, shutdownTimeoutMs).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
