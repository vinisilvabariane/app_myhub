import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Header, SectionTitle, styles as ui } from '../../src/components/ui';
import { useToast } from '../../src/components/Toast';
import { useAction } from '../../src/hooks/useAction';
import { todayIso } from '../../src/lib/dates';
import { pickTextFile, shareTextFile } from '../../src/lib/files';
import {
  exportEntriesCsv,
  exportMovementsCsv,
  exportReservesCsv,
  exportTasksCsv,
  importSheetCsv,
  SHEET_LABELS
} from '../../src/repo/backup';
import { COLORS, RADIUS, SHADOW } from '../../src/theme';

const EXPORTS = [
  { label: 'Lançamentos', file: 'lancamentos', icon: 'receipt-outline' as const, build: exportEntriesCsv },
  { label: 'Reservas', file: 'reservas', icon: 'shield-checkmark-outline' as const, build: exportReservesCsv },
  { label: 'Movimentações', file: 'movimentacoes', icon: 'swap-horizontal-outline' as const, build: exportMovementsCsv },
  { label: 'Tarefas', file: 'tarefas', icon: 'checkmark-circle-outline' as const, build: exportTasksCsv }
] as const;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { run, running } = useAction();
  const [busy, setBusy] = useState(false);

  const importCsv = () =>
    run(async () => {
      const text = await pickTextFile();
      if (text === null) return;
      const result = await importSheetCsv(text);
      const skipped = result.skipped ? ` · ${result.skipped} ignorada(s)` : '';
      return { message: `${SHEET_LABELS[result.kind]}: ${result.imported} importada(s)${skipped}.` };
    });

  const exportCsv = async (label: string, file: string, build: () => Promise<string>) => {
    setBusy(true);
    try {
      await shareTextFile(`${file}-${todayIso()}.csv`, await build(), `Backup de ${label}`);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Não foi possível exportar o arquivo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={local.screen}
      contentContainerStyle={[
        ui.page,
        { paddingTop: Math.max(insets.top, 14), paddingBottom: 30 + insets.bottom }
      ]}
    >
      <Header eyebrow="SEU APARELHO" title="Dados e backup" subtitle="Importe, confira e leve uma cópia com você." />

      <View style={local.localCard}>
        <View style={local.localIcon}><Ionicons name="phone-portrait" size={22} color={COLORS.leaf} /></View>
        <View style={ui.headerText}>
          <Text style={local.localTitle}>Armazenamento local</Text>
          <Text style={local.localText}>Sem conta e sem servidor. Seus dados vivem apenas neste aparelho.</Text>
        </View>
        <View style={local.statusDot} />
      </View>

      <View style={{ height: 8 }} />

      <SectionTitle>Trazer das planilhas</SectionTitle>
      <Card>
        <View style={local.cardLead}>
          <View style={local.cardIcon}><Ionicons name="cloud-upload-outline" size={21} color={COLORS.leaf} /></View>
          <View style={ui.headerText}>
            <Text style={local.cardTitle}>Importar um CSV</Text>
            <Text style={local.text}>O app reconhece lançamentos, reservas, movimentações e tarefas pelo cabeçalho.</Text>
          </View>
        </View>
        <View style={local.tip}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.blue} />
          <Text style={local.tipText}>Importe Reservas antes de Movimentações. Repetir o mesmo arquivo não duplica registros.</Text>
        </View>
        <Pressable style={local.primary} onPress={importCsv} disabled={running}>
          <Text style={local.primaryText}>{running ? 'Importando…' : 'Escolher arquivo CSV'}</Text>
          <Ionicons name="arrow-forward" size={17} color={COLORS.pine} />
        </Pressable>
      </Card>

      <SectionTitle>Exportar uma cópia</SectionTitle>
      <Text style={local.sectionHint}>Cada botão gera um CSV pronto para guardar ou abrir no Google Sheets.</Text>
      <View style={local.exportGrid}>
        {EXPORTS.map(item => (
          <Pressable
            key={item.file}
            style={[local.exportButton, busy && local.disabled]}
            onPress={() => void exportCsv(item.label, item.file, item.build)}
            disabled={busy}
          >
            <View style={local.exportIcon}><Ionicons name={item.icon} size={20} color={COLORS.leaf} /></View>
            <Text style={local.exportLabel}>{item.label}</Text>
            <Ionicons name="download-outline" size={16} color={COLORS.muted} />
          </Pressable>
        ))}
      </View>

      <View style={local.warning}>
        <Ionicons name="alert-circle-outline" size={19} color={COLORS.coral} />
        <Text style={local.warningText}>Desinstalar o app apaga o banco local. Exporte uma cópia antes de trocar de aparelho.</Text>
      </View>
    </ScrollView>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  localCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 16, marginBottom: 4, ...SHADOW.card },
  localIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(247,201,72,0.14)', alignItems: 'center', justifyContent: 'center' },
  localTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '800' },
  localText: { color: COLORS.muted, fontSize: 12, lineHeight: 16, marginTop: 3 },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.green },
  cardLead: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  cardIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '800' },
  text: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: COLORS.sand, borderRadius: RADIUS.md, padding: 13, marginTop: 15 },
  tipText: { flex: 1, color: COLORS.muted, fontSize: 11, lineHeight: 16 },
  primary: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.leaf, borderRadius: RADIUS.md, paddingHorizontal: 16, marginTop: 16 },
  primaryText: { color: COLORS.pine, fontSize: 15, fontWeight: '800' },
  sectionHint: { color: COLORS.muted, fontSize: 12, lineHeight: 16, marginTop: -4, marginBottom: 12 },
  exportGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  exportButton: { width: '48%', flexGrow: 1, minHeight: 100, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 15, justifyContent: 'space-between', ...SHADOW.card },
  exportIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  exportLabel: { color: COLORS.ink, fontSize: 13, fontWeight: '800' },
  disabled: { opacity: 0.5 },
  warning: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 22, padding: 15, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,107,92,0.1)' },
  warningText: { flex: 1, color: COLORS.coralSoft, fontSize: 12, lineHeight: 16 }
});
