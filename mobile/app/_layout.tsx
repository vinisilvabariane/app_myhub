import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import migrations from '../drizzle/migrations';
import { ToastProvider } from '../src/components/Toast';
import { getDatabaseError, initializeDatabase } from '../src/db/client';
import { migrateDatabase } from '../src/db/migrate';
import { ensureSelfPerson } from '../src/repo/tasks';
import { COLORS, DISPLAY } from '../src/theme';

/**
 * Portao de migracao: nada renderiza antes do schema estar aplicado, senao a primeira
 * consulta encontraria tabela inexistente. Equivale ao `setupApp`/`setupFinanceApp` que
 * o Apps Script rodava no `doGet`, mas versionado.
 *
 * Antes disso, checa se o banco abriu. No navegador ele so abre em pagina cross-origin
 * isolated — ver `src/db/client.ts`.
 */
export default function RootLayout() {
  const [databaseState, setDatabaseState] = useState<
    | { phase: 'opening' | 'migrating'; error: null }
    | { phase: 'ready'; error: null }
    | { phase: 'error'; error: Error }
  >(() => {
    const error = getDatabaseError();
    return error ? { phase: 'error', error } : { phase: 'opening', error: null };
  });

  useEffect(() => {
    if (databaseState.phase === 'error') return;
    let cancelled = false;

    void (async () => {
      try {
        await initializeDatabase();
        if (cancelled) return;
        setDatabaseState({ phase: 'migrating', error: null });
        await migrateDatabase(migrations);
        if (cancelled) return;
        await ensureSelfPerson();
        if (cancelled) return;
        setDatabaseState({ phase: 'ready', error: null });
      } catch (error) {
        if (cancelled) return;
        setDatabaseState({
          phase: 'error',
          error: error instanceof Error ? error : new Error(String(error))
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (databaseState.phase === 'error') {
    return <DatabaseUnavailable message={databaseState.error.message} />;
  }

  if (databaseState.phase === 'opening') {
    return <PreparingData message="Abrindo banco local…" />;
  }

  if (databaseState.phase === 'migrating') {
    return <PreparingData message="Preparando seus dados…" />;
  }

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.paper },
            headerTitleStyle: { fontWeight: '800', color: COLORS.ink, fontFamily: DISPLAY },
            headerTintColor: COLORS.leaf,
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: COLORS.paper }
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="reserves" options={{ headerShown: false }} />
          <Stack.Screen name="reserve/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="analytics" options={{ headerShown: false }} />
          <Stack.Screen name="notifications" options={{ headerShown: false }} />
        </Stack>
      </ToastProvider>
    </SafeAreaProvider>
  );
}

function PreparingData({ message }: { message: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={COLORS.leaf} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

function Blocked({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <ScrollView contentContainerStyle={styles.center}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </ScrollView>
  );
}

/**
 * Explica o que fazer em vez de mostrar uma tela de crash. O caso do navegador tem
 * instrucao propria porque a causa nao e o app, e a pagina nao estar isolada.
 */
function DatabaseUnavailable({ message }: { message: string }) {
  const isWeb = Platform.OS === 'web';
  // `crossOriginIsolated` e a propria condicao que o navegador usa para expor
  // `SharedArrayBuffer`, entao serve para confirmar a causa em vez de adivinhar.
  const isolated = typeof globalThis.crossOriginIsolated === 'boolean'
    ? globalThis.crossOriginIsolated
    : null;

  if (isWeb && isolated === false) {
    return (
      <Blocked title="Esta página não está isolada">
        <Text style={styles.text}>
          No navegador o banco roda em WebAssembly e precisa de <Text style={styles.code}>SharedArrayBuffer</Text>,
          que só existe em página <Text style={styles.strong}>cross-origin isolated</Text>.
        </Text>
        <Text style={styles.text}>
          Inicie o Expo e o proxy juntos, a partir da pasta do app, e abra a porta indicada:
        </Text>
        <Text style={styles.code}>npm run web</Text>
        <Text style={styles.code}>http://localhost:8080</Text>
        <Text style={styles.hint}>
          Você está em {typeof location === 'undefined' ? 'uma origem desconhecida' : location.origin}.
          Se já é a 8080 e o erro continua, pare o processo e execute o comando novamente.
        </Text>
        <Text style={styles.hint}>
          Em aparelho ou emulador o SQLite é nativo e nada disso é necessário.
        </Text>
      </Blocked>
    );
  }

  return (
    <Blocked title="Não foi possível abrir o banco">
      <Text style={styles.text}>{message}</Text>
      {isWeb ? (
        <Text style={styles.hint}>
          O suporte a web do expo-sqlite é alpha. Em aparelho ou emulador o SQLite é nativo.
        </Text>
      ) : null}
    </Blocked>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    gap: 14,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    backgroundColor: COLORS.paper
  },
  title: {
    fontFamily: DISPLAY,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: COLORS.ink,
    textAlign: 'center'
  },
  text: { color: COLORS.ink, fontSize: 14, textAlign: 'center', lineHeight: 21, maxWidth: 460 },
  strong: { fontWeight: '800' },
  code: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    color: COLORS.leaf,
    backgroundColor: COLORS.sand,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    overflow: 'hidden'
  },
  hint: { color: COLORS.muted, fontSize: 12, textAlign: 'center', lineHeight: 18, maxWidth: 460 }
});
