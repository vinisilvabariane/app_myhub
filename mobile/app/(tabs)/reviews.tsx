import { Ionicons } from '@expo/vector-icons';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EditorSheet, Fab, Field, Segment, ripple, styles as ui } from '../../src/components/ui';
import { WaveHeader } from '../../src/components/WaveHeader';
import { REVIEW_KINDS, type Review, type ReviewKind } from '../../src/db/schema';
import { useAction } from '../../src/hooks/useAction';
import { deleteReview, reviewsQuery, saveReview } from '../../src/repo/reviews';
import { COLORS, DISPLAY, RADIUS, SHADOW } from '../../src/theme';

/**
 * Estante pessoal: avalia filmes e livros com nota de 0 a 10, uma descrição curta e um
 * resumo mais longo. Mesmo visual escuro nativo dos outros módulos.
 */

type Filter = 'Todos' | ReviewKind;
type Form = { id: string; kind: ReviewKind; title: string; description: string; rating: number; summary: string };
const emptyForm = (): Form => ({ id: '', kind: 'Filme', title: '', description: '', rating: 8, summary: '' });

const KIND_ICON: Record<ReviewKind, keyof typeof Ionicons.glyphMap> = {
  Filme: 'film-outline',
  Livro: 'book-outline'
};

function formatRating(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

// Verde ótimo, âmbar mediano, coral fraco — leitura rápida da nota sem precisar ler o número.
function ratingColor(value: number): string {
  if (value >= 7) return COLORS.green;
  if (value >= 5) return COLORS.leaf;
  return COLORS.coral;
}

export default function ReviewsScreen() {
  const insets = useSafeAreaInsets();
  const result = useLiveQuery(reviewsQuery);
  const [filter, setFilter] = useState<Filter>('Todos');
  const [editing, setEditing] = useState<Review | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const all = result.data ?? [];
  const list = useMemo(() => (filter === 'Todos' ? all : all.filter(item => item.kind === filter)), [all, filter]);
  const openNew = () => {
    setEditing(null);
    setSheetOpen(true);
  };

  return (
    <View style={local.screen}>
      <WaveHeader kicker="FILMES E LIVROS" title="Resenhas" />
      <ScrollView
        style={local.flex}
        contentContainerStyle={[ui.page, { paddingTop: 16, paddingBottom: 100 + insets.bottom }]}
      >
        <View style={local.filter}>
          <Segment
            value={filter}
            onChange={setFilter}
            columns
            options={[
              { value: 'Todos' as const, label: 'Todos' },
              { value: 'Filme' as const, label: 'Filmes' },
              { value: 'Livro' as const, label: 'Livros' }
            ]}
          />
        </View>

        {list.length ? (
          list.map(review => (
            <ReviewCard key={review.id} review={review} onOpen={() => { setEditing(review); setSheetOpen(true); }} />
          ))
        ) : (
          <Pressable style={local.emptyCard} onPress={openNew}>
            <View style={local.emptyIcon}>
              <Ionicons name="star-outline" size={22} color={COLORS.leaf} />
            </View>
            <Text style={local.emptyTitle}>Nada avaliado ainda</Text>
            <Text style={local.emptyText}>
              Guarde o que achou de um filme ou livro, com nota de 0 a 10 e um resumo.
            </Text>
          </Pressable>
        )}
      </ScrollView>
      <Fab onPress={openNew} accessibilityLabel="Nova avaliação" />
      <ReviewSheet visible={sheetOpen} review={editing} onClose={() => setSheetOpen(false)} />
    </View>
  );
}

function ReviewCard({ review, onOpen }: { review: Review; onOpen: () => void }) {
  return (
    <Pressable style={local.card} onPress={onOpen} android_ripple={ripple.dark} accessibilityRole="button">
      <View style={local.cardMark}>
        <Ionicons name={KIND_ICON[review.kind]} size={20} color={COLORS.leaf} />
      </View>
      <View style={local.cardBody}>
        <Text style={local.cardTitle} numberOfLines={1}>
          {review.title}
        </Text>
        <Text style={local.cardKind}>{review.kind}</Text>
        {review.description ? (
          <Text style={local.cardText} numberOfLines={2}>
            {review.description}
          </Text>
        ) : null}
      </View>
      <View style={[local.score, { borderColor: ratingColor(review.rating) }]}>
        <Text style={[local.scoreValue, { color: ratingColor(review.rating) }]}>{formatRating(review.rating)}</Text>
        <Text style={local.scoreMax}>/10</Text>
      </View>
    </Pressable>
  );
}

function ReviewSheet({ visible, review, onClose }: { visible: boolean; review: Review | null; onClose: () => void }) {
  const [form, setForm] = useState<Form>(emptyForm);
  const { run, running } = useAction();
  useEffect(() => {
    if (visible) {
      setForm(
        review
          ? {
              id: review.id,
              kind: review.kind,
              title: review.title,
              description: review.description,
              rating: review.rating,
              summary: review.summary
            }
          : emptyForm()
      );
    }
  }, [visible, review]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(current => ({ ...current, [key]: value }));
  const step = (delta: number) =>
    setForm(current => ({ ...current, rating: Math.min(Math.max(Math.round((current.rating + delta) * 2) / 2, 0), 10) }));

  const remove = () =>
    Alert.alert('Excluir avaliação?', 'Esta ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void run(() => deleteReview(form.id), onClose) }
    ]);

  return (
    <EditorSheet
      visible={visible}
      title={review ? 'Editar avaliação' : 'Nova avaliação'}
      onClose={onClose}
      onSave={() => run(() => saveReview(form), onClose)}
      saving={running}
      saveLabel={review ? 'Salvar alterações' : 'Guardar avaliação'}
    >
      <Segment
        label="Tipo"
        value={form.kind}
        onChange={value => set('kind', value)}
        options={REVIEW_KINDS.map(value => ({ value, label: value }))}
      />
      <Field
        label="Título"
        value={form.title}
        onChangeText={value => set('title', value)}
        placeholder={form.kind === 'Filme' ? 'Ex.: Cidade de Deus' : 'Ex.: Dom Casmurro'}
        autoFocus={!review}
        maxLength={160}
      />

      <Text style={ui.inputLabel}>Nota (0 a 10)</Text>
      <View style={local.rating}>
        <Pressable style={local.stepButton} onPress={() => step(-0.5)} android_ripple={ripple.dark} accessibilityLabel="Diminuir nota">
          <Ionicons name="remove" size={22} color={COLORS.ink} />
        </Pressable>
        <View style={local.ratingValueBox}>
          <Text style={[local.ratingValue, { color: ratingColor(form.rating) }]}>{formatRating(form.rating)}</Text>
          <Text style={local.ratingMax}>/ 10</Text>
        </View>
        <Pressable style={local.stepButton} onPress={() => step(0.5)} android_ripple={ripple.dark} accessibilityLabel="Aumentar nota">
          <Ionicons name="add" size={22} color={COLORS.ink} />
        </Pressable>
      </View>

      <Field
        label="Descrição (opcional)"
        value={form.description}
        onChangeText={value => set('description', value)}
        placeholder="Do que se trata, em uma linha"
        multiline
        maxLength={400}
      />
      <Field
        label="Resumo (opcional)"
        value={form.summary}
        onChangeText={value => set('summary', value)}
        placeholder="O que você achou, pontos altos e baixos"
        multiline
        maxLength={4000}
      />

      {review ? (
        <Pressable style={local.remove} onPress={remove}>
          <Text style={local.removeText}>Excluir avaliação</Text>
        </Pressable>
      ) : null}
    </EditorSheet>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  kicker: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  title: { color: COLORS.ink, fontFamily: DISPLAY, fontSize: 32, fontWeight: '800', letterSpacing: -0.6, marginTop: 3 },
  add: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.leaf, alignItems: 'center', justifyContent: 'center' },
  filter: { marginBottom: 8 },

  card: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 15, marginBottom: 12, overflow: 'hidden', ...SHADOW.card },
  cardMark: { width: 42, height: 42, borderRadius: 13, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1 },
  cardTitle: { color: COLORS.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  cardKind: { color: COLORS.muted, fontSize: 11, fontWeight: '700', marginTop: 2 },
  cardText: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  score: { width: 54, height: 54, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  scoreValue: { fontFamily: DISPLAY, fontSize: 20, fontWeight: '800', letterSpacing: -0.6 },
  scoreMax: { color: COLORS.muted, fontSize: 9, fontWeight: '700', marginTop: -1 },

  emptyCard: { backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 24, alignItems: 'center', marginTop: 4, ...SHADOW.card },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontWeight: '800', fontSize: 16, color: COLORS.ink, marginTop: 12 },
  emptyText: { color: COLORS.muted, fontSize: 13, textAlign: 'center', marginTop: 5, lineHeight: 19 },

  rating: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 15 },
  stepButton: { width: 54, height: 54, borderRadius: RADIUS.md, backgroundColor: COLORS.sand, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ratingValueBox: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 6, backgroundColor: COLORS.sand, borderRadius: RADIUS.md, minHeight: 50 },
  ratingValue: { fontFamily: DISPLAY, fontSize: 30, fontWeight: '800', letterSpacing: -1 },
  ratingMax: { color: COLORS.muted, fontSize: 14, fontWeight: '700' },
  remove: { alignItems: 'center', paddingVertical: 14 },
  removeText: { color: COLORS.coral, fontSize: 13, fontWeight: '800' }
});
