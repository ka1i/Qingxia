"use client";

import { useEffect } from "react";
import { useToolboxPreferences } from "./preferences-provider";

export function VisitRecorder({ id }: { id: string }) {
  const { recordVisit } = useToolboxPreferences();
  useEffect(() => {
    recordVisit(id);
  }, [id, recordVisit]);
  return null;
}
