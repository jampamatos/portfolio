import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';

const root = fileURLToPath(new URL('..', import.meta.url));
const serve = sirv(root, { dev: true, maxAge: 0 });
const publicAsset = /^\/src\/(?:assets|css|data|js|locales)\/(?:[\w-]+\/)*[\w.-]+$/;
const publicFiles = new Set(['/', '/index.html', '/resume.pdf']);

export function createPortfolioServer() {
    return createServer((request, response) => {
        const pathname = request.url.split('?')[0];
        if (!['GET', 'HEAD'].includes(request.method)) {
            response.writeHead(405, { Allow: 'GET, HEAD' }).end();
            return;
        }
        if (publicFiles.has(pathname) || publicAsset.test(pathname)) {
            serve(request, response, () => response.writeHead(404).end());
            return;
        }
        response.writeHead(404).end();
    });
}
