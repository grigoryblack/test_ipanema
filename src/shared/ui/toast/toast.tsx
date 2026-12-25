"use client";

import { Toast } from "@base-ui/react/toast";
import { CircleAlert, X } from "lucide-react";

import { Button } from "../button/button";
import { OVERLAP_CODE } from "@/shared/booking.constants";
import type { ApiError } from "@/shared/lib/api";

/** Единый менеджер для React Query и обработчиков интерфейса. */
export const toast = Toast.createToastManager();

/** Повторная ошибка обновляет существующее уведомление и его таймер. */
export const notifyError = (error: unknown) => {
  const message =
    error instanceof TypeError || error instanceof SyntaxError
      ? "Не удалось связаться с сервером. Попробуйте ещё раз."
      : error instanceof Error && error.message
        ? error.message
        : "Не удалось выполнить действие. Попробуйте ещё раз.";

  if ((error as ApiError | null)?.code === OVERLAP_CODE) return;

  toast.add({
    id: "error-" + message,
    type: "error",
    priority: "high",
    title: "Ошибка",
    description: message,
  });
};

/** Выводит ошибки поверх текущего экрана, сохраняя фокус в форме. */
const ToastList = () => {
  const { toasts } = Toast.useToastManager();

  return (
    <Toast.Portal>
      <Toast.Viewport
        aria-label="Уведомления"
        className="fixed top-4 right-4 z-100 flex w-[min(21rem,calc(100vw-2rem))] flex-col gap-2 outline-none"
      >
        {toasts.map((item) => (
          <Toast.Root
            key={item.id}
            toast={item}
            data-slot="toast"
            className="flex items-start gap-2 rounded-lg border bg-card p-3 text-card-foreground shadow-lg transition-opacity data-starting-style:opacity-0 data-ending-style:opacity-0 data-limited:hidden"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0 text-destructive"
              aria-hidden="true"
            />

            <Toast.Content className="min-w-0 flex-1">
              <Toast.Title className="text-[13px]! leading-4! font-semibold tracking-normal! mt-0!" />

              <Toast.Description className="mt-0.5 max-h-48 overflow-auto text-xs! leading-4 wrap-anywhere text-muted-foreground" />
            </Toast.Content>

            <Toast.Close
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-mt-1 -mr-1"
                />
              }
              aria-label="Закрыть уведомление"
            >
              <X />
            </Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
};

/** Общий контейнер уведомлений shadcn/ui на Base UI. */
export const Toaster = () => (
  <Toast.Provider toastManager={toast} timeout={6000} limit={3}>
    <ToastList />
  </Toast.Provider>
);
