import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View
} from 'react-native';
import { COLORS, SERIF } from '../theme';

/** Primitivos compartilhados. Toda tela monta a partir daqui para o app parecer um app. */

export function Header({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionIcon = 'add',
  onAction
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionIcon?: keyof typeof Ionicons.glyphMap;
  onAction?: () => void;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {onAction && actionLabel ? (
        <Pressable style={styles.primaryButton} onPress={onAction} accessibilityRole="button">
          <Ionicons name={actionIcon} size={17} color="#fff" />
          <Text style={styles.primaryButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Metric({
  label,
  value,
  color = COLORS.ink,
  hint
}: {
  label: string;
  value: string;
  color?: string;
  hint?: string;
}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label.toUpperCase()}</Text>
      <Text style={[styles.metricValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {hint ? <Text style={styles.metricHint}>{hint}</Text> : null}
    </View>
  );
}

export function Badge({
  label,
  background = COLORS.sand,
  color = COLORS.ink
}: {
  label: string;
  background?: string;
  color?: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name="checkmark" size={22} color={COLORS.leaf} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {action}
    </View>
  );
}

export function Field({
  label,
  hint,
  multiline = false,
  ...props
}: TextInputProps & { label: string; hint?: string; multiline?: boolean }) {
  return (
    <View style={styles.field}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        multiline={multiline}
        placeholderTextColor="#89938f"
        {...props}
      />
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

/** Segmento de escolha unica. Substitui o `<select>` das telas web. */
export function Segment<T extends string | number>({
  label,
  options,
  value,
  onChange,
  columns
}: {
  label?: string;
  // Sempre a forma `{ value, label }`: a uniao com `readonly T[]` derrotava a inferencia
  // do generico e `T` caia para `string | number`.
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  columns?: boolean;
}) {
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <View style={[styles.segment, columns && styles.segmentWrap]}>
        {options.map(option => {
          const active = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              style={[styles.choice, active && styles.choiceActive, columns && styles.choiceAuto]}
              onPress={() => onChange(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.choiceText, active && styles.choiceTextActive]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Toggle({
  label,
  value,
  onChange,
  hint
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  hint?: string;
}) {
  return (
    <Pressable
      style={styles.toggleRow}
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <View style={[styles.checkbox, value && styles.checkboxOn]}>
        {value ? <Ionicons name="checkmark" size={15} color="#fff" /> : null}
      </View>
      <View style={styles.headerText}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
      </View>
    </Pressable>
  );
}

export function Chips<T extends string | number>({
  label,
  options,
  selected,
  onToggle
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  onToggle: (value: T) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.chips}>
        {options.map(option => {
          const active = selected.includes(option.value);
          return (
            <Pressable
              key={String(option.value)}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onToggle(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function SecondaryButton({
  label,
  icon,
  onPress,
  disabled
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={[styles.secondaryButton, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      {icon ? <Ionicons name={icon} size={15} color={COLORS.ink} /> : null}
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={[styles.primaryWide, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

/** Folha de edicao. Substitui o modal Bootstrap das telas web. */
export function EditorSheet({
  visible,
  title,
  onClose,
  onSave,
  saveLabel = 'Salvar',
  saving = false,
  children
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSave: () => void;
  saveLabel?: string;
  saving?: boolean;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.sheet}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.sheetPage} keyboardShouldPersistTaps="handled">
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{title}</Text>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button">
                <Text style={styles.close}>Fechar</Text>
              </Pressable>
            </View>
            {children}
            <PrimaryButton label={saving ? 'Salvando…' : saveLabel} onPress={onSave} disabled={saving} />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerText: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
  eyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.5, color: COLORS.leaf },
  title: {
    fontFamily: SERIF,
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -1.2,
    color: COLORS.ink,
    marginTop: 4
  },
  subtitle: { color: COLORS.muted, fontSize: 13, marginTop: 5, lineHeight: 19 },
  primaryButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.pine,
    borderRadius: 16,
    paddingHorizontal: 14
  },
  primaryWide: {
    minHeight: 52,
    marginTop: 8,
    backgroundColor: COLORS.pine,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryButtonText: { color: '#fff', fontWeight: '800' },
  disabled: { opacity: 0.5 },
  card: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.line,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginBottom: 11,
    shadowColor: '#12343B',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1
  },
  metric: {
    flex: 1,
    minWidth: 104,
    backgroundColor: COLORS.sand,
    borderRadius: 16,
    padding: 14
  },
  metricLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 1, color: COLORS.muted },
  metricValue: { fontFamily: SERIF, fontSize: 21, fontWeight: '700', letterSpacing: -0.6, marginTop: 5 },
  metricHint: { fontSize: 10, color: COLORS.muted, marginTop: 3 },
  badge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8 },
  badgeText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.2 },
  empty: { alignItems: 'center', paddingVertical: 44, paddingHorizontal: 24 },
  emptyIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontWeight: '800', fontSize: 15, color: COLORS.ink, marginTop: 8 },
  emptyText: { color: COLORS.muted, fontSize: 13, textAlign: 'center', marginTop: 4, lineHeight: 19 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 9
  },
  sectionTitle: { fontFamily: SERIF, fontWeight: '700', fontSize: 21, color: COLORS.ink },
  field: { marginBottom: 14 },
  inputLabel: { fontSize: 12, fontWeight: '800', color: COLORS.ink, marginBottom: 6 },
  fieldHint: { fontSize: 11, color: COLORS.muted, marginTop: 5, lineHeight: 16 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 14,
    backgroundColor: '#fff',
    paddingHorizontal: 13,
    color: COLORS.ink,
    fontSize: 15
  },
  inputMultiline: { height: 92, textAlignVertical: 'top', paddingTop: 12 },
  segment: { flexDirection: 'row', gap: 8 },
  segmentWrap: { flexWrap: 'wrap' },
  choice: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 10
  },
  choiceAuto: { flex: 0, flexGrow: 1, flexBasis: '30%' },
  choiceActive: { backgroundColor: COLORS.pine, borderColor: COLORS.pine },
  choiceText: { fontWeight: '800', color: COLORS.muted, fontSize: 13 },
  choiceTextActive: { color: '#fff' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 },
  toggleLabel: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#99a8a3',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff'
  },
  checkboxOn: { backgroundColor: COLORS.leaf, borderColor: COLORS.leaf },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    minWidth: 46,
    minHeight: 40,
    paddingHorizontal: 11,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e5e9e5'
  },
  chipActive: { backgroundColor: COLORS.pine },
  chipText: { fontSize: 12, fontWeight: '800', color: COLORS.muted },
  chipTextActive: { color: '#fff' },
  secondaryButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 10
  },
  secondaryText: { fontWeight: '800', color: COLORS.ink, fontSize: 13 },
  sheet: { flex: 1, backgroundColor: COLORS.paper },
  sheetPage: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: 20, paddingBottom: 54 },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22
  },
  sheetTitle: { fontFamily: SERIF, fontSize: 26, fontWeight: '700', color: COLORS.ink, flex: 1 },
  close: { color: COLORS.leaf, fontWeight: '800' },
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 40 },
  row: { flexDirection: 'row', gap: 9 },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 6 }
});
