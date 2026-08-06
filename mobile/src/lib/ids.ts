import * as Crypto from 'expo-crypto';

/** Substitui `Utilities.getUuid()`. IDs estaveis, nunca posicao de linha. */
export function newId(): string {
  return Crypto.randomUUID();
}
