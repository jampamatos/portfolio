import { createPortfolioServer } from './static-site.mjs';

const host = process.env.JAMPINDOWS_HOST || '127.0.0.1';
const port = Number(process.env.JAMPINDOWS_PORT || 3000);
const server = createPortfolioServer();

server.listen(port, host, () => console.log('Jampindows http://' + host + ':' + server.address().port));
