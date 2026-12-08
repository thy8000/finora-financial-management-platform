import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { env } from "@/config/env";
import { loginSchema } from "@/features/auth/schemas";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { resetRateLimit } from "@/server/rate-limit";

// Hash fixo para manter o custo do bcrypt mesmo quando o e-mail não existe,
// reduzindo a diferença de tempo entre usuário existente e inexistente.
const DUMMY_PASSWORD_HASH =
  "$2b$12$Z9F5W.zK07IRsoE4rnKcEumuz4raltF1B11mUwxe.9OuR3hCYVb4S";

const providers: NextAuthConfig["providers"] = [
  Credentials({
    name: "Credenciais",
    credentials: {
      email: { label: "E-mail", type: "email" },
      password: { label: "Senha", type: "password" },
    },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials);

      if (!parsed.success) {
        return null;
      }

      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email },
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          passwordHash: true,
          tokenVersion: true,
        },
      });

      if (!user?.passwordHash) {
        await verifyPassword(parsed.data.password, DUMMY_PASSWORD_HASH);
        return null;
      }

      const passwordMatches = await verifyPassword(
        parsed.data.password,
        user.passwordHash,
      );

      if (!passwordMatches) {
        return null;
      }

      resetRateLimit(`login:${parsed.data.email}`);

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        tokenVersion: user.tokenVersion,
      };
    },
  }),
];

if (env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: env.AUTH_GOOGLE_ID,
      clientSecret: env.AUTH_GOOGLE_SECRET,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  secret: env.AUTH_SECRET,
  trustHost: true,
  session: {
    // O provider Credentials do Auth.js grava a sessão como JWT.
    // O tokenVersion permite invalidar sessões após troca de senha.
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.tokenVersion = user.tokenVersion ?? 0;
      }

      if (!token.id) {
        return token;
      }

      const currentUser = await prisma.user.findUnique({
        where: { id: token.id },
        select: {
          tokenVersion: true,
          emailVerified: true,
        },
      });

      if (!currentUser || currentUser.tokenVersion !== token.tokenVersion) {
        return null;
      }

      token.emailVerified = Boolean(currentUser.emailVerified);

      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id ?? "";
      session.user.tokenVersion = token.tokenVersion ?? 0;
      session.user.isEmailVerified = Boolean(token.emailVerified);

      return session;
    },
  },
});
