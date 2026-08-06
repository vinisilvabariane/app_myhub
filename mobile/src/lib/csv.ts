/**
 * Leitura e escrita dos CSV exportados pelas planilhas dos apps Apps Script.
 *
 * O separador e detectado na linha de cabecalho porque o Sheets exporta `,` e o
 * Excel pt-BR exporta `;`. Cabecalhos sao comparados sem acento e sem caixa, para
 * `Descricao`, `Descrição` e `DESCRICAO` cairem no mesmo campo.
 */

const BOM = '\uFEFF';
const COMBINING_MARKS = /[\u0300-\u036f]/g;

export type CsvTable = { header: string[]; rows: string[][] };

export function normalizeHeader(value: string): string {
  return value
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function splitRow(row: string, delimiter: string): string[] {
  const out: string[] = [];
  let value = '';
  let quoted = false;

  for (let index = 0; index < row.length; index += 1) {
    const char = row[index];
    if (char === '"') {
      if (quoted && row[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      out.push(value.trim());
      value = '';
    } else {
      value += char;
    }
  }
  out.push(value.trim());
  return out;
}

export function parseCsv(text: string): CsvTable {
  const withoutBom = text.startsWith(BOM) ? text.slice(BOM.length) : text;
  const lines = withoutBom.trim().split(/\r?\n/);
  if (lines.length < 2) return { header: [], rows: [] };

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const header = splitRow(lines[0], delimiter).map(normalizeHeader);
  const rows = lines
    .slice(1)
    .filter(line => line.trim())
    .map(line => splitRow(line, delimiter));

  return { header, rows };
}

/** Acesso por nome de coluna, tolerante a coluna ausente ou fora de ordem. */
export function rowReader(header: readonly string[], row: readonly string[]) {
  return (...names: string[]): string => {
    for (const name of names) {
      const index = header.indexOf(normalizeHeader(name));
      if (index >= 0) return row[index] ?? '';
    }
    return '';
  };
}

function csvCell(value: unknown): string {
  const text = String(value ?? '');
  return /[;",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** BOM na frente para o Excel pt-BR abrir os acentos corretamente. */
export function toCsv(header: readonly string[], rows: readonly unknown[][]): string {
  return BOM + [header, ...rows].map(row => row.map(csvCell).join(';')).join('\r\n');
}

export function hasColumns(header: readonly string[], ...names: string[]): boolean {
  return names.every(name => header.includes(normalizeHeader(name)));
}
