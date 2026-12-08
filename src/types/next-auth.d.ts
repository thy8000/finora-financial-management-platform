import "next-auth";
import "@auth/core/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      tokenVersion: number;
      isEmailVerified: boolean;
    };
  }

  interface User {
    tokenVersion?: number;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    tokenVersion?: number;
    emailVerified?: boolean;
  }
}
