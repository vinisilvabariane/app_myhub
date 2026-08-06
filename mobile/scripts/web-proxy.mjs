/**
 * Proxy de desenvolvimento que torna o app usável no navegador.
 *
 * No web o `expo-sqlite` roda um SQLite em WebAssembly que guarda o banco em
 * `SharedArrayBuffer`. O navegador só expõe `SharedArrayBuffer` em páginas
 * cross-origin isolated, o que exige estes dois headers na resposta do documento:
 *
 *   Cross-Origin-Opener-Policy: same-origin
 *   Cross-Origin-Embedder-Policy: credentialless
 *
 * O dev server do Expo serve o HTML por middleware próprio, que roda antes de
 * `server.enhanceMiddleware` do `metro.config.js` — ver o comentário lá. Então não há
 * ponto de injeção dentro do Expo. Este proxy fica na frente e adiciona os headers em
 * tudo, inclusive no documento.
 *
 * O upgrade de WebSocket é repassado para o HMR continuar funcionando.
 *
 * Uso: suba `npx expo start --web` num terminal, este script noutro, e abra a porta
 * deste (8080 por padrão), não a do Expo.
 */

import http from 'node:http';
import net from 'node:net';

const LISTEN_PORT = Number(process.env.PROXY_PORT ?? 8080);
const TARGET_HOST = process.env.EXPO_HOST ?? '127.0.0.1';
const TARGET_PORT = Number(process.env.EXPO_PORT ?? 8081);

const ISOLATION_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
  'Cross-Origin-Resource-Policy': 'cross-origin'
};

const server = http.createServer((clientReq, clientRes) => {
  const upstream = http.request(
    {
      host: TARGET_HOST,
      port: TARGET_PORT,
      method: clientReq.method,
      path: clientReq.url,
      headers: { ...clientReq.headers, host: `${TARGET_HOST}:${TARGET_PORT}` }
    },
    upstreamRes => {
      clientRes.writeHead(upstreamRes.statusCode ?? 502, {
        ...upstreamRes.headers,
        ...ISOLATION_HEADERS
      });
      upstreamRes.pipe(clientRes);
    }
  );

  upstream.on('error', error => {
    clientRes.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    clientRes.end(
      `Não foi possível falar com o dev server do Expo em ${TARGET_HOST}:${TARGET_PORT}.\n` +
        `Suba "npx expo start --web" primeiro.\n\n${error.message}\n`
    );
  });

  clientReq.pipe(upstream);
});

// HMR e o inspector usam WebSocket; sem repassar o upgrade o navegador recarrega sozinho
// em loop e o fast refresh morre.
server.on('upgrade', (clientReq, clientSocket, head) => {
  const upstreamSocket = net.connect(TARGET_PORT, TARGET_HOST, () => {
    const headerLines = Object.entries(clientReq.headers)
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
      .join('\r\n');

    upstreamSocket.write(
      `${clientReq.method} ${clientReq.url} HTTP/1.1\r\n${headerLines}\r\n\r\n`
    );
    if (head?.length) upstreamSocket.write(head);
    upstreamSocket.pipe(clientSocket);
    clientSocket.pipe(upstreamSocket);
  });

  const drop = () => {
    upstreamSocket.destroy();
    clientSocket.destroy();
  };
  upstreamSocket.on('error', drop);
  clientSocket.on('error', drop);
});

server.listen(LISTEN_PORT, () => {
  console.log(`Proxy cross-origin isolated:  http://localhost:${LISTEN_PORT}`);
  console.log(`Encaminhando para o Expo em:  http://${TARGET_HOST}:${TARGET_PORT}`);
  console.log('\nAbra a porta do proxy no navegador, nao a do Expo.');
});
