"use client";
import { Button } from "@/shared/ui/button/button";
import { Skeleton } from "@/shared/ui/skeleton/skeleton";
import { Badge } from "@/shared/ui/badge/badge";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  useMutation,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { CalendarCheck, LogOut } from "lucide-react";
import type { Account } from "@/shared/booking.types";
import { Auth, Preview } from "@/features/auth";
import { Dashboard } from "@/features/dashboard";
import { PublicCalendar } from "@/features/calendar";
import { createQueryClient } from "@/shared/lib/query-client";
import { api } from "@/shared/lib/api";
import type { ScreenProps } from "./screen.types";

/** Не вычисляет локальные даты посетителя до гидратации. */
const subscribe = () => () => {};

/** Выбирает публичную страницу, форму входа или кабинет. */
const Content = (props: ScreenProps) => {
  const { initial, calendar } = props;

  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const { data, refetch } = useQuery({
    queryKey: ["account"],
    queryFn: () => api<Account | null>("account"),
    initialData: initial,
  });

  const logout = useMutation({
    mutationFn: async () => {
      await api("logout", {});

      location.replace("/login");
    },
  });

  // При изменении сессии в другой вкладке заново проверяем маршрут на сервере.
  useEffect(() => {
    if (!calendar && Boolean(initial) !== Boolean(data)) {
      location.replace(data ? "/main" : "/login");
    }
  }, [calendar, initial, data]);

  return (
    <>
      <header>
        <Link href="/" className="logo">
          <CalendarCheck />
          Slotly
        </Link>

        {data ? (
          <div className="row">
            <Link href="/main">{data.name}</Link>

            <Button
              size="icon"
              variant="outline"
              aria-label="Выйти"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              <LogOut size={17} />
            </Button>
          </div>
        ) : (
          <Badge variant="secondary">Онлайн-запись</Badge>
        )}
      </header>

      <main>
        {ready && !calendar && !initial && !data ? (
          <div className="hero">
            <section>
              <h1>
                Ваше время
                <br />
                <em>по расписанию</em>
              </h1>

              <p>
                Создайте календарь для бизнеса или войдите, чтобы управлять
                своими записями.
              </p>

              <Auth done={async () => location.replace("/main")} />
            </section>

            <Preview />
          </div>
        ) : !ready ? (
          <Skeleton
            role="status"
            aria-label="Загружаем расписание"
            className="mx-auto h-60 max-w-3xl"
          />
        ) : calendar ? (
          <PublicCalendar calendar={calendar} initial={data} done={refetch} />
        ) : (
          data && <Dashboard user={data} done={refetch} />
        )}
      </main>
    </>
  );
};

/** Изолирует кеш данных на экземпляр приложения. */
export const Screen = (props: ScreenProps) => {
  const [client] = useState(createQueryClient);

  return (
    <QueryClientProvider client={client}>
      <Content {...props} />
    </QueryClientProvider>
  );
};
