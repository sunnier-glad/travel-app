import { useCallback, useEffect, useMemo, useState } from "react";
import { getAppVersion, type AppVersionInfo } from "../api/app";
import { currentAppVersion } from "../version";

type UpdateState = {
  isChecking: boolean;
  update: AppVersionInfo | null;
  error: string;
  dismissed: boolean;
};

export function useAppUpdate() {
  const [state, setState] = useState<UpdateState>({
    isChecking: false,
    update: null,
    error: "",
    dismissed: false
  });

  const checkForUpdate = useCallback(async () => {
    setState((current) => ({ ...current, isChecking: true, error: "" }));
    try {
      const version = await getAppVersion();
      const hasUpdate = version.latestVersionCode > currentAppVersion.code;
      setState((current) => ({
        ...current,
        isChecking: false,
        update: hasUpdate ? version : null,
        dismissed: hasUpdate ? current.dismissed : false
      }));
    } catch (error) {
      setState((current) => ({
        ...current,
        isChecking: false,
        error: error instanceof Error ? error.message : "版本检查失败"
      }));
    }
  }, []);

  useEffect(() => {
    void checkForUpdate();
  }, [checkForUpdate]);

  const dismiss = useCallback(() => {
    setState((current) => (current.update?.forceUpdate ? current : { ...current, dismissed: true }));
  }, []);

  const visibleUpdate = useMemo(() => {
    if (!state.update) return null;
    if (state.update.forceUpdate) return state.update;
    return state.dismissed ? null : state.update;
  }, [state.dismissed, state.update]);

  return {
    currentVersion: currentAppVersion,
    update: visibleUpdate,
    isChecking: state.isChecking,
    error: state.error,
    dismiss,
    checkForUpdate
  };
}
