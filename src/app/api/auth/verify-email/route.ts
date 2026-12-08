import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/login?verified=0", url.origin));
  }

  const record = await prisma.authToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      userId: true,
      type: true,
      expiresAt: true,
      usedAt: true,
    },
  });

  if (
    !record ||
    record.type !== "EMAIL_VERIFICATION" ||
    record.usedAt ||
    record.expiresAt <= new Date()
  ) {
    return NextResponse.redirect(new URL("/login?verified=0", url.origin));
  }

  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: now },
    }),
    prisma.authToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    }),
    prisma.authToken.updateMany({
      where: {
        userId: record.userId,
        type: "EMAIL_VERIFICATION",
        usedAt: null,
      },
      data: { usedAt: now },
    }),
  ]);

  return NextResponse.redirect(new URL("/login?verified=1", url.origin));
}
