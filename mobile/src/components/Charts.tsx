import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../lib/money';
import { CHART, COLORS } from '../theme';

/**
 * Graficos desenhados com Views, sem biblioteca.
 *
 * Regras aplicadas: um unico eixo por grafico (nunca dois eixos y), topo da barra
 * arredondado ancorado na linha de base, 2px de folga entre barras vizinhas, grade e
 * eixo recessivos, legenda sempre presente com duas ou mais series e rotulo direto
 * apenas nos extremos — nunca um numero em cada ponto.
 */

const COLUMN_HEIGHT = 132;
const COLUMN_WIDTH = 11;
const GROUP_GAP = 2;

export type Series = { key: string; label: string; color: string };

export function Legend({ series }: { series: readonly Series[] }) {
  if (series.length < 2) return null;
  return (
    <View style={styles.legend}>
      {series.map(item => (
        <View key={item.key} style={styles.legendItem}>
          <View style={[styles.legendMark, { backgroundColor: item.color }]} />
          <Text style={styles.legendText}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Colunas agrupadas por mes. Rola na horizontal porque 60 meses nao cabem numa tela de
 * celular e comprimir viraria borrao.
 */
export function GroupedColumns({
  points,
  series,
  scaleHint
}: {
  points: readonly { label: string; values: Record<string, number> }[];
  series: readonly Series[];
  scaleHint?: string;
}) {
  const max = Math.max(
    ...points.flatMap(point => series.map(item => Math.abs(point.values[item.key] ?? 0))),
    1
  );

  return (
    <View>
      <Legend series={series} />
      <View style={styles.scaleRow}>
        <Text style={styles.scaleText}>topo da escala {formatMoney(max)}</Text>
        {scaleHint ? <Text style={styles.scaleText}>{scaleHint}</Text> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.plotScroll}>
        <View>
          <View style={styles.plot}>
            <View style={styles.gridLine} />
            <View style={[styles.gridLine, styles.gridMid]} />
            {points.map(point => (
              <View key={point.label} style={styles.group}>
                {series.map(item => {
                  const value = Math.abs(point.values[item.key] ?? 0);
                  const height = Math.max((value / max) * COLUMN_HEIGHT, value > 0 ? 3 : 0);
                  return (
                    <View
                      key={item.key}
                      style={[styles.column, { height, backgroundColor: item.color }]}
                    />
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.axis} />
          <View style={styles.labels}>
            {points.map((point, index) => (
              <View key={point.label} style={styles.labelSlot}>
                {/* Rotula so um mes a cada tres: um por coluna vira ruido. */}
                <Text style={styles.labelText}>{index % 3 === 0 ? point.label : ''}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/** Serie unica ao longo do tempo. Barras abaixo da linha de base ficam na cor de saida. */
export function SignedColumns({
  points,
  positiveColor = CHART.income,
  negativeColor = CHART.expense
}: {
  points: readonly { label: string; value: number }[];
  positiveColor?: string;
  negativeColor?: string;
}) {
  const max = Math.max(...points.map(point => Math.abs(point.value)), 1);

  return (
    <View>
      <View style={styles.scaleRow}>
        <Text style={styles.scaleText}>topo da escala {formatMoney(max)}</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.plotScroll}>
        <View>
          <View style={styles.signedPlot}>
            {points.map(point => {
              const positive = point.value >= 0;
              const height = Math.max((Math.abs(point.value) / max) * (COLUMN_HEIGHT / 2), 2);
              return (
                <View key={point.label} style={styles.signedSlot}>
                  <View style={styles.signedHalf}>
                    {positive ? (
                      <View style={[styles.columnUp, { height, backgroundColor: positiveColor }]} />
                    ) : null}
                  </View>
                  <View style={styles.baseline} />
                  <View style={styles.signedHalfBottom}>
                    {!positive ? (
                      <View style={[styles.columnDown, { height, backgroundColor: negativeColor }]} />
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.labels}>
            {points.map((point, index) => (
              <View key={point.label} style={styles.labelSlot}>
                <Text style={styles.labelText}>{index % 3 === 0 ? point.label : ''}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Ranking por magnitude: um so tom, do maior para o menor. Cor por categoria seria
 * arco-iris sem informacao nenhuma, porque a identidade ja esta escrita no rotulo.
 */
export function RankedBars({
  items,
  color,
  emptyText
}: {
  items: readonly { category: string; value: number }[];
  color: string;
  emptyText: string;
}) {
  if (!items.length) return <Text style={styles.empty}>{emptyText}</Text>;

  const max = Math.max(...items.map(item => item.value), 1);

  return (
    <View style={styles.ranked}>
      {items.map(item => (
        <View key={item.category} style={styles.rankedRow}>
          <View style={styles.rankedHead}>
            <Text style={styles.rankedLabel} numberOfLines={1}>
              {item.category}
            </Text>
            <Text style={styles.rankedValue}>{formatMoney(item.value)}</Text>
          </View>
          <View style={styles.rankedTrack}>
            <View
              style={[
                styles.rankedFill,
                { width: `${Math.max((item.value / max) * 100, 1)}%`, backgroundColor: color }
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 13, marginBottom: 9 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendMark: { width: 9, height: 9, borderRadius: 2 },
  legendText: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  scaleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 6 },
  scaleText: { fontSize: 10, color: COLORS.muted },
  plotScroll: { marginHorizontal: -2 },
  plot: {
    height: COLUMN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 7,
    paddingHorizontal: 2
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: CHART.grid
  },
  gridMid: { top: COLUMN_HEIGHT / 2 },
  group: { flexDirection: 'row', alignItems: 'flex-end', gap: GROUP_GAP },
  column: { width: COLUMN_WIDTH, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { height: 1, backgroundColor: CHART.axis, opacity: 0.45, marginTop: 0 },
  labels: { flexDirection: 'row', gap: 7, paddingHorizontal: 2, marginTop: 5 },
  labelSlot: { width: COLUMN_WIDTH * 3 + GROUP_GAP * 2 },
  labelText: { fontSize: 9, color: COLORS.muted },
  signedPlot: { flexDirection: 'row', gap: 7, paddingHorizontal: 2 },
  signedSlot: { width: COLUMN_WIDTH * 3 + GROUP_GAP * 2 },
  signedHalf: { height: COLUMN_HEIGHT / 2, justifyContent: 'flex-end' },
  signedHalfBottom: { height: COLUMN_HEIGHT / 2, justifyContent: 'flex-start' },
  baseline: { height: 1, backgroundColor: CHART.axis, opacity: 0.45 },
  columnUp: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  columnDown: { borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  ranked: { gap: 12 },
  rankedRow: { gap: 6 },
  rankedHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  rankedLabel: { flex: 1, fontSize: 12, fontWeight: '700', color: COLORS.ink },
  rankedValue: { fontSize: 12, color: COLORS.muted, fontVariant: ['tabular-nums'] },
  rankedTrack: { height: 8, borderRadius: 4, backgroundColor: COLORS.sand, overflow: 'hidden' },
  rankedFill: { height: 8, borderRadius: 4 },
  empty: { fontSize: 12, color: COLORS.muted, lineHeight: 18 }
});
