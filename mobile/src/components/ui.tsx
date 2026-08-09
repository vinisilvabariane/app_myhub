import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
import { COLORS, DISPLAY, GRADIENTS, RADIUS, RIPPLE, SHADOW } from '../theme';

/**
 * Preenche o pai com o gradiente da marca (violeta). Fica atrás do conteúdo — o pai só
 * precisa de `overflow: 'hidden'` e um `borderRadius`. Usado no cartão de saldo, no topo
 * das telas, nos botões e no FAB.
 */
export function Gradient({
  colors = GRADIENTS.brand,
  style
}: {
  colors?: readonly [string, string, ...string[]];
  style?: object;
}) {
  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents="none"
    />
  );
}

/** Primitivos compartilhados. Toda tela monta a partir daqui para o app parecer um app. */

/** Ripple do Android por superfície. No iOS o `Pressable` cai no realce padrão. */
export const ripple = {
  amber: { color: RIPPLE.onAmber, borderless: false },
  dark: { color: RIPPLE.onDark, borderless: false },
  icon: { color: RIPPLE.onDark, borderless: true, radius: 22 }
} as const;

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
      {onAction ? (
        <Pressable
          style={[styles.headerAction, !actionLabel && styles.headerActionRound]}
          onPress={onAction}
          android_ripple={ripple.amber}
          accessibilityRole="button"
          accessibilityLabel={actionLabel ?? 'Adicionar'}
        >
          <Ionicons name={actionIcon} size={actionLabel ? 17 : 24} color={COLORS.pine} />
          {actionLabel ? <Text style={styles.headerActionText}>{actionLabel}</Text> : null}
        </Pressable>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/**
 * Card de destaque preenchido com o gradiente da marca (texto em branco). Usado com
 * parcimônia — só onde vale chamar atenção, como o número-título de uma projeção.
 */
export function GradientCard({
  children,
  style,
  colors = GRADIENTS.hero
}: {
  children: ReactNode;
  style?: object;
  colors?: readonly [string, string, ...string[]];
}) {
  return (
    <View style={[styles.gradientCard, style]}>
      <Gradient colors={colors} />
      {children}
    </View>
  );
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
        <Ionicons name="sparkles-outline" size={22} color={COLORS.leaf} />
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
        placeholderTextColor={COLORS.muted}
        {...props}
      />
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

/** Segmento de escolha unica. Controle segmentado estilo iOS: trilho + polegar ativo. */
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
              android_ripple={active ? ripple.amber : ripple.dark}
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
      android_ripple={ripple.dark}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <View style={[styles.checkbox, value && styles.checkboxOn]}>
        {value ? <Ionicons name="checkmark" size={15} color={COLORS.pine} /> : null}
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
              android_ripple={active ? ripple.amber : ripple.dark}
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
      android_ripple={ripple.dark}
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
      style={({ pressed }) => [styles.primaryWide, disabled && styles.disabled, pressed && styles.pressed]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Gradient colors={GRADIENTS.brand} />
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

/**
 * Botão de ação flutuante (Material). Fica no canto inferior direito, acima da barra de
 * abas, como a ação primária "criar" de cada tela. Cantos arredondados estilo M3, ripple
 * e elevação — o padrão que o Android espera para "adicionar".
 */
export function Fab({
  onPress,
  icon = 'add',
  label,
  accessibilityLabel
}: {
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  label?: string;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.fab, label ? styles.fabExtended : null, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label ?? 'Adicionar'}
    >
      <Gradient colors={GRADIENTS.brand} />
      <Ionicons name={icon} size={26} color={COLORS.pine} />
      {label ? <Text style={styles.fabLabel}>{label}</Text> : null}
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
        <View style={styles.grabber} />
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.sheetPage} keyboardShouldPersistTaps="handled">
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{title}</Text>
              <Pressable
                onPress={onClose}
                hitSlop={12}
                android_ripple={ripple.icon}
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                style={styles.sheetClose}
              >
                <Ionicons name="close" size={20} color={COLORS.ink} />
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
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 18,
    paddingTop: 4
  },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, color: COLORS.muted },
  title: {
    fontFamily: DISPLAY,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: COLORS.ink,
    marginTop: 3
  },
  subtitle: { color: COLORS.muted, fontSize: 13, marginTop: 7, lineHeight: 19 },
  headerAction: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.leaf,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    overflow: 'hidden'
  },
  headerActionRound: { width: 50, height: 50, borderRadius: 25, paddingHorizontal: 0 },
  headerActionText: { color: COLORS.pine, fontWeight: '800', fontSize: 13 },
  primaryButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.leaf,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16
  },
  primaryWide: {
    minHeight: 54,
    marginTop: 10,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  pressed: { opacity: 0.9 },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 22,
    minWidth: 62,
    height: 62,
    paddingHorizontal: 18,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
    ...SHADOW.fab
  },
  fabExtended: { paddingHorizontal: 22 },
  fabLabel: { color: COLORS.pine, fontWeight: '800', fontSize: 15 },
  primaryButtonText: { color: COLORS.pine, fontWeight: '800', fontSize: 15 },
  disabled: { opacity: 0.5 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 12,
    ...SHADOW.card
  },
  gradientCard: {
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 12,
    overflow: 'hidden',
    ...SHADOW.raised
  },
  metric: {
    flex: 1,
    minWidth: 104,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    paddingHorizontal: 15,
    ...SHADOW.card
  },
  metricLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6, color: COLORS.muted },
  metricValue: { fontFamily: DISPLAY, fontSize: 22, fontWeight: '800', letterSpacing: -0.6, marginTop: 6 },
  metricHint: { fontSize: 10, color: COLORS.muted, marginTop: 4 },
  badge: { paddingVertical: 4, paddingHorizontal: 9, borderRadius: RADIUS.pill },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.2 },
  empty: { alignItems: 'center', paddingVertical: 44, paddingHorizontal: 24 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontWeight: '800', fontSize: 16, color: COLORS.ink, marginTop: 12 },
  emptyText: { color: COLORS.muted, fontSize: 13, textAlign: 'center', marginTop: 5, lineHeight: 19 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 11
  },
  sectionTitle: { fontFamily: DISPLAY, fontWeight: '800', fontSize: 19, letterSpacing: -0.3, color: COLORS.ink },
  field: { marginBottom: 15 },
  inputLabel: { fontSize: 13, fontWeight: '700', color: COLORS.ink, marginBottom: 8 },
  fieldHint: { fontSize: 12, color: COLORS.muted, marginTop: 6, lineHeight: 16 },
  input: {
    minHeight: 50,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.sand,
    paddingHorizontal: 15,
    color: COLORS.ink,
    fontSize: 15
  },
  inputMultiline: { height: 104, textAlignVertical: 'top', paddingTop: 14 },
  segment: { flexDirection: 'row', gap: 4, backgroundColor: COLORS.sand, borderRadius: RADIUS.md, padding: 4 },
  segmentWrap: { flexWrap: 'wrap' },
  choice: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    overflow: 'hidden'
  },
  choiceAuto: { flex: 0, flexGrow: 1, flexBasis: '30%' },
  choiceActive: { backgroundColor: COLORS.leaf },
  choiceText: { fontWeight: '700', color: COLORS.muted, fontSize: 13 },
  choiceTextActive: { color: COLORS.pine, fontWeight: '800' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 15 },
  toggleLabel: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.sand
  },
  checkboxOn: { backgroundColor: COLORS.leaf, borderColor: COLORS.leaf },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minWidth: 48,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.sand,
    overflow: 'hidden'
  },
  chipActive: { backgroundColor: COLORS.leaf },
  chipText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  chipTextActive: { color: COLORS.pine, fontWeight: '800' },
  secondaryButton: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    gap: 6,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.sand,
    paddingHorizontal: 12,
    overflow: 'hidden'
  },
  secondaryText: { fontWeight: '700', color: COLORS.ink, fontSize: 14 },
  sheet: { flex: 1, backgroundColor: COLORS.paper },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: COLORS.lineStrong, marginTop: 8 },
  sheetPage: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: 20, paddingBottom: 54 },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 22
  },
  sheetTitle: { fontFamily: DISPLAY, fontSize: 24, fontWeight: '800', letterSpacing: -0.4, color: COLORS.ink, flex: 1 },
  sheetClose: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 40 },
  row: { flexDirection: 'row', gap: 10 },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6 }
});
