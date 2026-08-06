import { useCallback, useState } from 'react';
import { useToast } from '../components/Toast';

/**
 * Porte do padrao `withSuccessHandler`/`withFailureHandler`: bloqueia o botao enquanto
 * a escrita corre, mostra a mensagem que o repositorio devolveu e, no erro, o
 * `error.message` que a validacao do dominio lancou.
 */
export function useAction() {
  const toast = useToast();
  const [running, setRunning] = useState(false);

  const run = useCallback(
    async (
      action: () => Promise<{ message: string } | void>,
      onSuccess?: () => void
    ): Promise<boolean> => {
      setRunning(true);
      try {
        const result = await action();
        if (result?.message) toast(result.message);
        onSuccess?.();
        return true;
      } catch (error) {
        toast(error instanceof Error ? error.message : 'Não foi possível concluir a ação.');
        return false;
      } finally {
        setRunning(false);
      }
    },
    [toast]
  );

  return { run, running };
}
