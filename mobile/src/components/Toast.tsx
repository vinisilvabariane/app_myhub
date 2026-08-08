import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, Text } from 'react-native';
import { COLORS } from '../theme';

/**
 * Substitui o toast do Bootstrap das telas web e o par
 * `withSuccessHandler`/`withFailureHandler` do `google.script.run`: sucesso e erro
 * chegam ao usuario pelo mesmo canal.
 */

type ToastFn = (message: string) => void;

const ToastContext = createContext<ToastFn>(() => {});

export function useToast(): ToastFn {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback<ToastFn>(
    next => {
      if (!next) return;
      setMessage(next);
      if (timer.current) clearTimeout(timer.current);

      Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start(() =>
          setMessage('')
        );
      }, 2600);
    },
    [opacity]
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {message ? (
        <Animated.View style={[styles.toast, { opacity }]} pointerEvents="none" accessibilityRole="alert">
          <Text style={styles.text}>{message}</Text>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: Platform.OS === 'ios' ? 104 : 88,
    backgroundColor: COLORS.ink,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16
  },
  text: { color: COLORS.pine, fontSize: 13, fontWeight: '700', lineHeight: 18 }
});
