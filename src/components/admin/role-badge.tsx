import { ShieldCheck, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/lib/admin/format";
import type { UserRole } from "@/types/database";

export function RoleBadge({ role }: { role: UserRole }) {
  const isAdmin = role === "admin";

  return (
    <Badge variant={isAdmin ? "ink" : "default"}>
      {isAdmin ? (
        <ShieldCheck className="h-3 w-3" />
      ) : (
        <UserRound className="h-3 w-3" />
      )}
      {ROLE_LABELS[role]}
    </Badge>
  );
}
