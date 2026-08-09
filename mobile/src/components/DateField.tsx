import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { createElement, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { formatLongDate, parseIsoDate, toIsoDate } from '../lib/dates';
import { COLORS, RADIUS } from '../theme';
import { ripple, styles } from './ui';

/**
 * Datas-somente entram pelo seletor nativo e saem sempre como `YYYY-MM-DD`. A conversao
 * usa `parseIsoDate`/`toIsoDate`, ancorados ao meio-dia local, para o fuso do aparelho
 * nunca empurrar a data escolhida para o dia anterior.
 */
export function DateField({
  label,
  value,
  onChange,
  hint,
  clearable = false,
  placeholder = 'Escolher data'
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  hint?: string;
  clearable?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.field}>
        <Text style={styles.inputLabel}>{label}</Text>
        <View style={styles.row}>
          <View style={[styles.input, dateStyles.webWrap]}>
            {createElement('input', {
              type: 'date',
              value: value ?? '',
              'aria-label': label,
              onChange: (event: { target: { value: string } }) => onChange(event.target.value),
              style: dateStyles.webInput
            })}
          </View>
          {clearable && value ? (
            <Pressable
              style={dateStyles.clearIcon}
              onPress={() => onChange('')}
              android_ripple={ripple.dark}
              accessibilityRole="button"
              accessibilityLabel="Limpar data"
            >
              <Ionicons name="close" size={18} color={COLORS.muted} />
            </Pressable>
          ) : null}
        </View>
        {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.field}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          style={[styles.input, dateStyles.button]}
          onPress={() => setOpen(true)}
          accessibilityRole="button"
        >
          <Text style={[dateStyles.value, !value && dateStyles.placeholder]}>
            {value ? formatLongDate(value) : placeholder}
          </Text>
        </Pressable>
        {clearable && value ? (
          <Pressable
            style={dateStyles.clearIcon}
            onPress={() => onChange('')}
            android_ripple={ripple.dark}
            accessibilityRole="button"
            accessibilityLabel="Limpar data"
          >
            <Ionicons name="close" size={18} color={COLORS.muted} />
          </Pressable>
        ) : null}
      </View>
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}

      {open ? (
        <DateTimePicker
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          value={value ? parseIsoDate(value) : new Date()}
          onChange={(event, selected) => {
            if (Platform.OS !== 'ios') setOpen(false);
            if (event.type === 'dismissed') {
              setOpen(false);
              return;
            }
            if (selected) onChange(toIsoDate(selected));
            if (Platform.OS === 'ios') setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

const dateStyles = {
  button: { justifyContent: 'center' as const, flex: 1 },
  clearIcon: {
    width: 50,
    minHeight: 50,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.sand,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const
  },
  value: { color: COLORS.ink, fontSize: 15 },
  placeholder: { color: COLORS.muted },
  webWrap: { flex: 1, justifyContent: 'center' as const, paddingVertical: 0 },
  webInput: {
    width: '100%',
    minHeight: 46,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    color: COLORS.ink,
    fontSize: 15,
    fontFamily: 'inherit'
  }
};

/** Seletor de mes de referencia: `YYYY-MM`. */
export function MonthField({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (month: string) => void;
}) {
  return (
    <DateField
      label={label}
      value={`${value}-01`}
      onChange={iso => onChange(iso.slice(0, 7))}
      placeholder="Escolher mês"
    />
  );
}
