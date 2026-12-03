import { useCallback, useEffect, useRef, useState } from "react";
import { ToastLayout, ToastLeadingIcon, ToastPosition, ToastState } from "./rds-comp-toast.types";

export const getStateClass = (state: ToastState): string => {
    const stateClass: Record<ToastState, string> = {
        [ToastState.Info]: "info",
        [ToastState.Success]: "success",
        [ToastState.Warning]: "warning",
        [ToastState.Error]: "error",
        [ToastState.Basic]: "basic",
    };
    return stateClass[state] ?? stateClass[ToastState.Basic];
};

export const getLayoutClass = (layout: ToastLayout): string => {
    const layoutClass: Record<ToastLayout, string> = {
        [ToastLayout.Download]: "download",
        [ToastLayout.Chat]: "chat",
        [ToastLayout.Request]: "request",
        [ToastLayout.Text]: "text",
    };
    return layoutClass[layout] ?? layoutClass[ToastLayout.Text];
};

export const getLeadingIconClass = (leadingIcon: ToastLeadingIcon): string => {
    const iconClass: Record<ToastLeadingIcon, string> = {
        [ToastLeadingIcon.Plus]: "plus",
        [ToastLeadingIcon.Circle]: "circle",
    };
    return iconClass[leadingIcon] ?? iconClass[ToastLeadingIcon.Circle];
};

export const getPositionClasses = (position?: ToastPosition) => {
    const positionClass: Record<ToastPosition, string> = {
        [ToastPosition.TopLeft]: "rds-comp-toast__container--top-left",
        [ToastPosition.TopCenter]: "rds-comp-toast__container--top-center",
        [ToastPosition.TopRight]: "rds-comp-toast__container--top-right",
        [ToastPosition.MiddleLeft]: "rds-comp-toast__container--middle-left",
        [ToastPosition.MiddleCenter]: "rds-comp-toast__container--middle-center",
        [ToastPosition.MiddleRight]: "rds-comp-toast__container--middle-right",
        [ToastPosition.BottomLeft]: "rds-comp-toast__container--bottom-left",
        [ToastPosition.BottomCenter]: "rds-comp-toast__container--bottom-center",
        [ToastPosition.BottomRight]: "rds-comp-toast__container--bottom-right",
    };
    return position ? positionClass[position] : positionClass[ToastPosition.TopLeft];
};

export const useToastTimer = (autohide?: boolean, delay?: number, onTimeout?: () => void) => {
    const onTimeoutRef = useRef(onTimeout);
    useEffect(() => {
        onTimeoutRef.current = onTimeout;
    }, [onTimeout]);
    const [showState, setShowState] = useState("show");
    const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const remainingRef = useRef<number>(delay ?? 3000);
    const startTimeRef = useRef<number>(0);
    const pausedRef = useRef(false);

    const clearTimer = useCallback(() => {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = undefined;
    }, []);

    const startTimer = useCallback((duration: number) => {
        clearTimer();
        pausedRef.current = false;
        startTimeRef.current = Date.now();
        timerRef.current = setTimeout(() => {
            timerRef.current = undefined;
            setShowState("hide");
            onTimeoutRef.current?.();
        }, duration);
    }, [clearTimer]);

    const pauseTimer = useCallback(() => {
        if (timerRef.current) {
            clearTimer();
            pausedRef.current = true;
            remainingRef.current -= Date.now() - startTimeRef.current;
        }
    }, [clearTimer]);

    const resumeTimer = useCallback(() => {
        // Only resume a timer that was actually paused (never one that is running or already fired).
        if (pausedRef.current) {
            startTimer(Math.max(remainingRef.current, 0));
        }
    }, [startTimer]);

    useEffect(() => {
        if (autohide) {
            remainingRef.current = delay ?? 3000;
            startTimer(remainingRef.current);
        }
        return () => {
            clearTimer();
            pausedRef.current = false;
        };
    }, [autohide, delay, startTimer, clearTimer]);

    return {
        showState,
        setShowState,
        pauseTimer,
        resumeTimer,
    };
};
