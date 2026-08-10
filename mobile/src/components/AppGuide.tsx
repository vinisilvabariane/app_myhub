import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, DISPLAY, GRADIENTS, RADIUS } from '../theme';
import { Gradient, ripple } from './ui';

type GuideStep = {
  icon: keyof typeof Ionicons.glyphMap;
  eyebrow: string;
  title: string;
  text: string;
};

const STEPS: readonly GuideStep[] = [
  {
    icon: 'sparkles-outline',
    eyebrow: 'BEM-VINDO AO MYHUB',
    title: 'Tudo o que importa, no mesmo lugar.',
    text: 'Acompanhe sua rotina, seu dinheiro e suas anotações sem precisar pular entre vários apps.'
  },
  {
    icon: 'grid-outline',
    eyebrow: 'SEU ESPAÇO, SEU RITMO',
    title: 'Use as abas para organizar o dia.',
    text: 'Finanças, agenda, tarefas e notas ficam sempre a um toque de distância na barra inferior.'
  },
  {
    icon: 'shield-checkmark-outline',
    eyebrow: 'PRONTO PARA COMEÇAR',
    title: 'Seus dados ficam com você.',
    text: 'O MyHub guarda suas informações no aparelho. Comece registrando a primeira coisa que você quer acompanhar.'
  }
];

export function AppGuide({ visible, onComplete }: { visible: boolean; onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const lastStep = step === STEPS.length - 1;

  function advance() {
    if (lastStep) {
      onComplete();
      return;
    }
    setStep(currentStep => currentStep + 1);
  }

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={onComplete}>
      <View style={styles.screen}>
        <View style={styles.orbLarge} />
        <View style={styles.orbSmall} />
        <View style={styles.content}>
          <View style={styles.hero}>
            <View style={styles.heroGlow} />
            <View style={styles.iconTile}>
              <Gradient colors={GRADIENTS.hero} />
              <Ionicons name={current.icon} size={48} color={COLORS.pine} />
            </View>
          </View>

          <View style={styles.copy}>
            <Text style={styles.eyebrow}>{current.eyebrow}</Text>
            <Text style={styles.title}>{current.title}</Text>
            <Text style={styles.text}>{current.text}</Text>
          </View>

          <View style={styles.footer}>
            <View style={styles.dots} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: STEPS.length, now: step + 1 }}>
              {STEPS.map((item, index) => <View key={item.title} style={[styles.dot, index === step && styles.dotActive]} />)}
            </View>
            <View style={styles.actions}>
              {step > 0 ? (
                <Pressable style={styles.backButton} onPress={() => setStep(currentStep => currentStep - 1)} android_ripple={ripple.dark}>
                  <Text style={styles.backLabel}>Voltar</Text>
                </Pressable>
              ) : <View />}
              <Pressable style={styles.nextButton} onPress={advance} android_ripple={ripple.amber} accessibilityRole="button">
                <Gradient />
                <Text style={styles.nextLabel}>{lastStep ? 'Começar' : 'Continuar'}</Text>
                <Ionicons name={lastStep ? 'checkmark' : 'arrow-forward'} size={18} color={COLORS.pine} />
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.card, overflow: 'hidden' },
  orbLarge: { position: 'absolute', top: -175, right: -145, width: 430, height: 430, borderRadius: 215, backgroundColor: COLORS.sunSoft },
  orbSmall: { position: 'absolute', top: 180, left: -100, width: 210, height: 210, borderRadius: 105, backgroundColor: COLORS.sand },
  content: { flex: 1, paddingHorizontal: 28, paddingTop: 76, paddingBottom: 36, justifyContent: 'space-between' },
  hero: { alignItems: 'center', justifyContent: 'center', minHeight: 244 },
  heroGlow: { position: 'absolute', width: 206, height: 206, borderRadius: 103, backgroundColor: '#E7E0FF' },
  iconTile: { width: 124, height: 124, borderRadius: 38, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-5deg' }], elevation: 8 },
  copy: { gap: 14, maxWidth: 420 },
  eyebrow: { color: COLORS.leaf, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: COLORS.ink, fontFamily: DISPLAY, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.7 },
  text: { color: COLORS.muted, fontSize: 16, lineHeight: 24 },
  footer: { gap: 24 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.lineStrong },
  dotActive: { width: 25, backgroundColor: COLORS.leaf },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 50 },
  backButton: { paddingHorizontal: 10, paddingVertical: 14, borderRadius: RADIUS.pill },
  backLabel: { color: COLORS.muted, fontSize: 15, fontWeight: '700' },
  nextButton: { minHeight: 52, paddingHorizontal: 20, borderRadius: RADIUS.pill, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  nextLabel: { color: COLORS.pine, fontSize: 15, fontWeight: '800' }
});
