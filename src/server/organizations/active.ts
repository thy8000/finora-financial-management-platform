import "server-only";

import { cookies } from "next/headers";
import type { Session } from "next-auth";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { pickActiveMembership } from "@/server/organizations/resolve";

export const ACTIVE_ORGANIZATION_COOKIE = "finora_org";

export type ActiveOrganizationContext = {
  user: Session["user"];
  organization: {
    id: string;
    name: string;
    slug: string;
    document: string | null;
    email: string | null;
    phone: string | null;
    timezone: string;
    currency: string;
    createdAt: Date;
  };
  membership: {
    id: string;
    role: "OWNER" | "ADMIN" | "MEMBER";
  };
  memberships: Array<{
    organizationId: string;
    role: "OWNER" | "ADMIN" | "MEMBER";
    organization: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
};

export const getActiveOrganization = cache(
  async (): Promise<ActiveOrganizationContext | null> => {
    const session = await auth();

    if (!session?.user?.id) {
      return null;
    }

    const cookieStore = await cookies();
    const selectedOrganizationId = cookieStore.get(
      ACTIVE_ORGANIZATION_COOKIE,
    )?.value;

    const memberships = await prisma.membership.findMany({
      where: {
        userId: session.user.id,
        organization: { archivedAt: null },
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            document: true,
            email: true,
            phone: true,
            timezone: true,
            currency: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    if (memberships.length === 0) {
      return null;
    }

    const membership = pickActiveMembership(
      memberships,
      selectedOrganizationId,
    );

    if (!membership) {
      return null;
    }

    return {
      user: session.user,
      organization: membership.organization,
      membership: {
        id: membership.id,
        role: membership.role,
      },
      memberships: memberships.map((item) => ({
        organizationId: item.organizationId,
        role: item.role,
        organization: {
          id: item.organization.id,
          name: item.organization.name,
          slug: item.organization.slug,
        },
      })),
    };
  },
);

export async function requireActiveOrganization() {
  const context = await getActiveOrganization();

  if (!context) {
    redirect("/onboarding");
  }

  return context;
}

export async function setActiveOrganizationCookie(
  organizationId: string,
): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ACTIVE_ORGANIZATION_COOKIE, organizationId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearActiveOrganizationCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_ORGANIZATION_COOKIE);
}
