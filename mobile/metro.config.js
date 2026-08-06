const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Lets `drizzle/migrations.js` resolve the generated .sql files.
config.resolver.sourceExts.push('sql');

// No web, `expo-sqlite` carrega um build WebAssembly do SQLite.
config.resolver.assetExts.push('wasm');

// O banco WASM guarda os dados em `SharedArrayBuffer`, que o navegador só expõe em
// páginas cross-origin isolated (headers COOP/COEP no documento). O dev server do Expo
// serve o HTML por middleware próprio, fora do alcance de `server.enhanceMiddleware`,
// então não há como injetar esses headers aqui — no `expo start --web` o app quebra em
// "SharedArrayBuffer is not defined". Rode em aparelho ou emulador; para testar no
// navegador, use `expo export --platform web` e sirva o `dist` com os dois headers.
// Os headers de produção ficam no plugin `expo-router` em `app.json`.

module.exports = config;
