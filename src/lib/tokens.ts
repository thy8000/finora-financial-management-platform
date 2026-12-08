import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Gera um token opaco de alta entropia para links de verificação,
 * recuperação de senha e convites.
 */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Tokens são aleatórios (não senhas), então SHA-256 é suficiente para
 * armazenar apenas o hash e impedir uso a partir de vazamento do banco.
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return timingSafeEqual(bufferA, bufferB);
}
