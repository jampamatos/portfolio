import { createPortfolioServer } from '../../scripts/static-site.mjs';

export default async function serveDuringTests(config) {
    const { hostname, port } = new URL(config.projects[0].use.baseURL);
    const server = createPortfolioServer();
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(Number(port), hostname, resolve);
    });
    return () => new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
        server.closeAllConnections();
    });
}
