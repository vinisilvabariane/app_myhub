import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, DISPLAY, GRADIENTS, RIPPLE } from '../theme';

/**
 * Cabeçalho ondulado — a assinatura visual do conceito "BankApp". Uma faixa de gradiente
 * violeta no topo com a borda inferior em ondas, e duas camadas de ondas em lavanda clara
 * na transição para o fundo, dando profundidade. O título fica em branco sobre o violeta.
 *
 * O `viewBox` é fixo em 400 de largura com `preserveAspectRatio="none"`: a onda estica na
 * horizontal para qualquer aparelho sem distorcer a altura das curvas.
 */

const VIEW_W = 400;

/** Preenche o topo inteiro e termina numa onda por volta de `baseY`. `phase` alterna a curva. */
function wavePath(height: number, baseY: number, phase = 0): string {
  const a = 20;
  if (phase === 0) {
    return `M0 0 H${VIEW_W} V${baseY} C 300 ${baseY + a}, 240 ${baseY - a}, 150 ${baseY} S 40 ${baseY + a}, 0 ${baseY - a / 2} Z`;
  }
  return `M0 0 H${VIEW_W} V${baseY - a / 2} C 320 ${baseY - a}, 250 ${baseY + a}, 155 ${baseY} S 45 ${baseY - a}, 0 ${baseY + a / 2} Z`;
}

export function WaveHeader({
  kicker,
  title,
  right,
  children,
  onBack,
  tall = false
}: {
  kicker?: string;
  title: string;
  right?: ReactNode;
  children?: ReactNode;
  onBack?: () => void;
  tall?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, 14);
  const height = (tall ? 250 : 156) + top;

  return (
    <View style={{ height }}>
      <Svg
        width="100%"
        height={height}
        viewBox={`0 0 ${VIEW_W} ${height}`}
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <SvgLinearGradient id="waveBrand" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={GRADIENTS.hero[0]} />
            <Stop offset="1" stopColor={GRADIENTS.hero[1]} />
          </SvgLinearGradient>
        </Defs>
        {/* Camadas de trás para frente: lavanda palíssima, lavanda média, gradiente por cima. */}
        <Path d={wavePath(height, height - 8, 1)} fill="#E8E2FC" />
        <Path d={wavePath(height, height - 26, 0)} fill="#CEC3FB" />
        <Path d={wavePath(height, height - 46, 1)} fill="url(#waveBrand)" />
      </Svg>

      <View style={[styles.content, { paddingTop: top + 8 }]}>
        <View style={styles.topRow}>
          {onBack ? (
            <Pressable
              style={styles.back}
              onPress={onBack}
              android_ripple={{ color: RIPPLE.onAmber, borderless: true, radius: 22 }}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </Pressable>
          ) : null}
          <View style={styles.headings}>
            {kicker ? <Text style={styles.kicker}>{kicker}</Text> : null}
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          </View>
          {right ? <View style={styles.right}>{right}</View> : null}
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  back: { width: 38, height: 38, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
  headings: { flex: 1 },
  kicker: { color: 'rgba(255,255,255,0.82)', fontSize: 12, fontWeight: '700', letterSpacing: 0.4, marginBottom: 4 },
  title: { color: '#FFFFFF', fontFamily: DISPLAY, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  right: { marginLeft: 8 }
});

/** Botão redondo translúcido para o canto do cabeçalho (ícone branco sobre o violeta). */
export const waveHeaderButton = {
  width: 46,
  height: 46,
  borderRadius: 23,
  backgroundColor: 'rgba(255,255,255,0.18)',
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  overflow: 'hidden' as const
};

export const WAVE_INK = COLORS.pine;
