import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listJourneyNodes,
  recordJourneyNode,
  removeJourneyNode,
  type JourneyNode,
} from "@/lib/atlas.functions";
import { useAuth } from "@/hooks/use-auth";
import { recordInteraction } from "@/lib/billing/upgrade-prompt";

/** Mapa filosófico personal, sincronizado con la cuenta. */
export function useJourney() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const list = useServerFn(listJourneyNodes);
  const record = useServerFn(recordJourneyNode);
  const remove = useServerFn(removeJourneyNode);

  const query = useQuery<JourneyNode[]>({
    queryKey: ["journey-nodes", user?.id ?? null],
    queryFn: () => list(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  // True once the person asked for a connection their plan does not include.
  const [limited, setLimited] = useState(false);
  const addMutation = useMutation({
    mutationFn: ({ explicit: _explicit, ...input }: { entityId: string; entityKind: string; reason?: string; explicit: boolean }) =>
      record({ data: input }),
    onSuccess: (res, vars) => {
      if (res.limited && vars.explicit) setLimited(true);
      // Only connections the person asked for count as an interaction; automatic visits do not.
      if (!res.limited && vars.explicit) recordInteraction();
      return qc.invalidateQueries({ queryKey: ["journey-nodes"] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (entityId: string) => remove({ data: { entityId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["journey-nodes"] }),
  });

  const add = useCallback(
    (entityId: string, entityKind: string, reason?: string, explicit = false) =>
      addMutation.mutate({ entityId, entityKind, explicit, ...(reason ? { reason } : {}) }),
    [addMutation],
  );

  return {
    nodes: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    retry: query.refetch,
    add,
    limited,
    remove: removeMutation.mutate,
  };
}
