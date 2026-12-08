import Link from "next/link";
import { LockKeyhole } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function AdvancedReportsUpgrade() {
  return (
    <Card className="border-primary/20 bg-primary/5 lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <LockKeyhole className="size-4 text-primary" aria-hidden="true" />
          Relatórios avançados no Pro
        </CardTitle>
        <CardDescription>
          Despesas por categoria, receitas por cliente e exportação PDF estão
          disponíveis no plano Pro.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          href="/settings/billing"
          className={cn(buttonVariants({ size: "sm" }), "gap-2")}
        >
          Ver planos
        </Link>
      </CardContent>
    </Card>
  );
}
