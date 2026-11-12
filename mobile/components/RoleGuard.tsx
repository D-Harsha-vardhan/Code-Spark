import React from "react";
import { useRouter } from "expo-router";

import { EmptyState } from "@/components/EmptyState";
import { ScreenContainer } from "@/components/ScreenContainer";
import type { UserRole } from "@/features/authentication/types";
import { useAuthStore } from "@/store/useAuthStore";

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <ScreenContainer scrollable={false}>
        <EmptyState
          icon="shield-lock-outline"
          title="Access Restricted"
          description="Your current role does not have permission to view this screen."
          actionLabel="Return to Home"
          onAction={() => router.replace("/(app)/home")}
        />
      </ScreenContainer>
    );
  }

  return <>{children}</>;
}

