import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, PrimaryButton, SecondaryButton, SectionTitle, styles as ui } from '../../src/components/ui';
import { WaveHeader } from '../../src/components/WaveHeader';
import { useToast } from '../../src/components/Toast';
import { useAction } from '../../src/hooks/useAction';
import { todayIso } from '../../src/lib/dates';
import { pickTextFile, shareTextFile } from '../../src/lib/files';
import { exportFullBackupCsv, importCsv } from '../../src/repo/backup';
import { COLORS, RADIUS, SHADOW } from '../../src/theme';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { run, running } = useAction();
  const [busy, setBusy] = useState(false);

  const restore = () =>
    run(async () => {
      const text = await pickTextFile();
      if (text === null) return;
      return importCsv(text);
    });

  const exportBackup = async () => {
    setBusy(true);
    try {
      await shareTextFile(
        `meu-erp-backup-${todayIso()}.csv`,
        await exportFullBackupCsv(),
        'Backup completo do Meu ERP'
      );
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Não foi possível exportar o backup.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={local.screen}>
      <WaveHeader kicker="SEU APARELHO" title="Dados e backup" />
      <ScrollView
        style={local.flex}
        contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 30 + insets.bottom }]}
      >
      <View style={local.localCard}>
        <View style={local.localIcon}><Ionicons name="phone-portrait" size={22} color={COLORS.leaf} /></View>
        <View style={ui.headerText}>
          <Text style={local.localTitle}>Armazenamento local</Text>
          <Text style={local.localText}>Sem conta e sem servidor. Seus dados vivem apenas neste aparelho.</Text>
        </View>
        <View style={local.statusDot} />
      </View>

      <SectionTitle>Backup completo</SectionTitle>
      <Card>
        <View style={local.cardLead}>
          <View style={local.cardIcon}><Ionicons name="archive-outline" size={21} color={COLORS.leaf} /></View>
          <View style={ui.headerText}>
            <Text style={local.cardTitle}>Exportar tudo em um arquivo</Text>
            <Text style={local.text}>
              Gera um único CSV com finanças, reservas, agenda, tarefas, notas e resenhas — tudo o que está no app.
            </Text>
          </View>
        </View>
        <PrimaryButton label={busy ? 'Gerando…' : 'Exportar backup completo'} onPress={exportBackup} disabled={busy} />
      </Card>

      <SectionTitle>Restaurar ou importar</SectionTitle>
      <Card>
        <View style={local.cardLead}>
          <View style={local.cardIcon}><Ionicons name="cloud-upload-outline" size={21} color={COLORS.leaf} /></View>
          <View style={ui.headerText}>
            <Text style={local.cardTitle}>Escolher um arquivo CSV</Text>
            <Text style={local.text}>
              Reconhece o backup completo automaticamente. Também aceita planilhas antigas (lançamentos, reservas, movimentações, tarefas).
            </Text>
          </View>
        </View>
        <View style={local.tip}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.blue} />
          <Text style={local.tipText}>Restaurar faz merge pelo ID: reimportar o mesmo arquivo não duplica nada.</Text>
        </View>
        <View style={{ height: 6 }} />
        <SecondaryButton
          label={running ? 'Importando…' : 'Escolher arquivo CSV'}
          icon="folder-open-outline"
          onPress={restore}
          disabled={running}
        />
      </Card>

      <View style={local.warning}>
        <Ionicons name="alert-circle-outline" size={19} color={COLORS.coral} />
        <Text style={local.warningText}>
          Desinstalar o app apaga o banco local. Exporte um backup antes de trocar de aparelho.
        </Text>
      </View>
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flex: { flex: 1 },
  localCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 16, marginBottom: 4, ...SHADOW.card },
  localIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(120,87,242,0.14)', alignItems: 'center', justifyContent: 'center' },
  localTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '800' },
  localText: { color: COLORS.muted, fontSize: 12, lineHeight: 16, marginTop: 3 },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.green },
  cardLead: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 14 },
  cardIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '800' },
  text: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: COLORS.sand, borderRadius: RADIUS.md, padding: 13 },
  tipText: { flex: 1, color: COLORS.muted, fontSize: 11, lineHeight: 16 },
  warning: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 22, padding: 15, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,107,92,0.1)' },
  warningText: { flex: 1, color: COLORS.coralSoft, fontSize: 12, lineHeight: 16 }
});
