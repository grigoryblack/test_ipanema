import { notifyError } from "@/shared/ui/toast";
import { useSearchParams } from "next/navigation";
import { StartBooking } from "@/features/start-booking";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/shared/ui/native-select/native-select";
import { Card } from "@/shared/ui/card/card";
import { Badge } from "@/shared/ui/badge/badge";
import { Button } from "@/shared/ui/button/button";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Copy, ExternalLink, Plus } from "lucide-react";

import type { ListProps, DashboardProps } from "./dashboard.types";
import { api } from "@/shared/lib/api";
import { Editor } from "@/features/editor";

/** Показывает историю и позволяет освободить будущее место. */
const Visits = (props: ListProps) => {
  const { visits, refresh } = props;

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      await api("cancel", { id });
      await refresh();
    },
  });

  return (
    <div>
      {!visits.length && <p>Записей пока нет</p>}

      {visits.map((v) => (
        <div key={v.id} className="row visit">
          <div>
            <strong>{v.client ?? v.name}</strong>

            <p>
              {new Date(v.start).toLocaleString("ru", {
                dateStyle: "long",
                timeStyle: "short",
              })}
            </p>

            {v.phone && (
              <small>
                {v.phone}{" "}
                <Badge variant={v.delivered ? "secondary" : "outline"}>
                  Webhook {v.delivered ? "доставлен" : "не доставлен"}
                </Badge>
              </small>
            )}
          </div>

          {new Date(v.start) > new Date() && (
            <Button
              variant="outline"
              disabled={cancel.isPending}
              onClick={() => {
                if (window.confirm("Отменить запись?")) cancel.mutate(v.id);
              }}
            >
              Отменить
            </Button>
          )}
        </div>
      ))}
    </div>
  );
};

/** Переключает кабинеты без повторной авторизации. */
export const Dashboard = (props: DashboardProps) => {
  const { user, done } = props;

  const [id, setId] = useState(user.businesses[0]?.id ?? "");

  const search = useSearchParams();

  const [view, show] = useState(() =>
    search.get("visits") === "1" ? "Мои записи" : id ? "Клиенты" : "Расписание",
  );

  const [copied, copy] = useState(false);

  const b = user.businesses.find((v) => v.id === id);

  const link = "/book/" + b?.slug;

  return (
    <Card className="card">
      <h2>Личный кабинет</h2>

      <div className="tabs">
        {["Расписание", "Клиенты", "Мои записи"].map((tab) => (
          <Button
            variant={view === tab ? "default" : "ghost"}
            key={tab}
            aria-pressed={view === tab}
            onClick={() => show(tab)}
          >
            {tab}
          </Button>
        ))}
      </div>

      {view === "Мои записи" ? (
        <>
          <StartBooking user={user} />

          <Visits visits={user.visits} refresh={done} />
        </>
      ) : (
        <>
          <div className="row">
            <NativeSelect
              aria-label="Бизнес"
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                copy(false);
              }}
            >
              {!id && (
                <NativeSelectOption value="">Новый бизнес</NativeSelectOption>
              )}

              {user.businesses.map((item) => (
                <NativeSelectOption value={item.id} key={item.id}>
                  {item.name || item.slug}
                </NativeSelectOption>
              ))}
            </NativeSelect>

            <Button
              variant="outline"
              onClick={() => {
                setId("");
                show("Расписание");
                copy(false);
              }}
            >
              <Plus size={16} /> Бизнес
            </Button>
          </div>

          {b && (
            <div className="row link">
              <a href={link}>
                {link} <ExternalLink size={15} />
              </a>

              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.origin + link);

                    copy(true);
                  } catch {
                    notifyError(
                      new Error(
                        "Не удалось скопировать ссылку. Скопируйте её вручную.",
                      ),
                    );
                  }
                }}
              >
                <Copy size={15} />

                {copied ? "Скопировано" : "Копировать"}
              </Button>
            </div>
          )}

          {view === "Расписание" ? (
            <Editor
              key={id}
              business={b}
              done={async (next) => {
                await done();
                setId(next);
                copy(false);
                show("Клиенты");
                window.scrollTo(0, 0);
              }}
            />
          ) : (
            <Visits
              visits={user.incoming.filter((v) => v.slug === b?.slug)}
              refresh={done}
            />
          )}
        </>
      )}
    </Card>
  );
};
