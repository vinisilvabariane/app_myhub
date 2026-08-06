/**
 * `migrations.js` e gerado pelo `drizzle-kit generate` e importa arquivos `.sql`, que o
 * `babel-plugin-inline-import` embute no bundle. Esta declaracao existe so para o
 * TypeScript resolver o import sem precisar de `allowJs`.
 */
declare const migrations: {
  journal: {
    entries: { idx: number; when: number; tag: string; breakpoints: boolean }[];
  };
  migrations: Record<string, string>;
};

export default migrations;
