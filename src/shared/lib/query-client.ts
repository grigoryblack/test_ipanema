import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";

import { notifyError } from "@/shared/ui/toast";

/** Обрабатывает ошибки после завершения повторных попыток запроса. */
export const createQueryClient = () =>
  new QueryClient({
    queryCache: new QueryCache({ onError: notifyError }),
    mutationCache: new MutationCache({ onError: notifyError }),
  });
