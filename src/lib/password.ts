import bcrypt from "bcryptjs";

/** Custo do bcrypt. Aumentar exige reavaliar o tempo de login. */
export const BCRYPT_COST = 12;

/** O bcrypt ignora bytes além de 72. Validamos isso nos schemas. */
export const PASSWORD_MAX_BYTES = 72;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(password, passwordHash);
  } catch {
    return false;
  }
}
