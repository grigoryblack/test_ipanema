import { Input } from "@/shared/ui/input/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/shared/ui/native-select/native-select";
import { Label } from "@/shared/ui/label/label";
import { Button } from "@/shared/ui/button/button";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { DEFAULT_INTERVAL, WEEK } from "@/shared/booking.constants";
import { businessSchema } from "@/shared/booking.schema";
import { api } from "@/shared/lib/api";
import { defaults, slugify } from "./editor.utils";
import type { EditorProps, DayProps } from "./editor.types";

/** Редактирует рабочие интервалы одного дня. */
const Day = (props: DayProps) => {
  const { day, items, change } = props;

  return (
    <div className="day">
      <div className="row">
        <strong>{WEEK[Number(day)] ?? day}</strong>

        {!items.length && <small>Выходной</small>}

        <Button
          variant="outline"
          type="button"
          onClick={() => change([...items, { ...DEFAULT_INTERVAL }])}
        >
          <Plus size={15} /> Интервал
        </Button>
      </div>

      {items.map((item, i) => {
        /** Заменяет один интервал без изменения остальных дней. */
        const patch = (part: Partial<typeof item>) =>
          change(items.map((v, j) => (j === i ? { ...v, ...part } : v)));

        return (
          <div className="interval" key={i}>
            <Input
              aria-label="Начало"
              type="time"
              required
              value={item.from}
              onChange={(e) => patch({ from: e.target.value })}
            />

            <Input
              aria-label="Конец"
              type="time"
              required
              value={item.to}
              onChange={(e) => patch({ to: e.target.value })}
            />

            <NativeSelect
              aria-label="Формат"
              value={item.capacity}
              onChange={(e) => patch({ capacity: +e.target.value })}
            >
              <NativeSelectOption value={1}>Индивидуальный</NativeSelectOption>

              <NativeSelectOption value={2}>Групповой</NativeSelectOption>

              {item.capacity > 2 && (
                <NativeSelectOption value={item.capacity}>
                  Групповой · {item.capacity} мест
                </NativeSelectOption>
              )}
            </NativeSelect>

            {item.capacity !== 1 && (
              <Input
                aria-label="Вместимость"
                type="number"
                min="2"
                required
                value={item.capacity || ""}
                onChange={(e) => patch({ capacity: +e.target.value })}
              />
            )}

            <Button
              variant="outline"
              type="button"
              size="icon"
              aria-label="Удалить интервал"
              onClick={() => change(items.filter((_, j) => j !== i))}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        );
      })}
    </div>
  );
};

/** Настраивает шаблон, исключения и параметры доступности. */
export const Editor = (props: EditorProps) => {
  const { business, done } = props;

  const [b, set] = useState(() => business ?? defaults());

  const [manual, setManual] = useState(!!business);

  const [date, setDate] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      const parsed = businessSchema.safeParse(b);

      if (!parsed.success) throw new Error(parsed.error.issues[0].message);

      const result = await api<{ id: string }>("businesses", b);

      await done(result.id);
    },
  });
  /** Меняет только выбранную дату или день недели. */
  const day = (key: string) => (
    <Day
      key={key}
      day={key}
      items={b.schedule[key] ?? []}
      change={(items) =>
        set({ ...b, schedule: { ...b.schedule, [key]: items } })
      }
    />
  );

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <h2>{business ? "Настройки бизнеса" : "Новый бизнес"}</h2>

      <Label className="grid gap-2 leading-snug">
        Название бизнеса · необязательно
        <Input
          placeholder="Студия йоги"
          maxLength={80}
          value={b.name}
          onChange={(e) =>
            set({
              ...b,
              name: e.target.value,
              slug: manual ? b.slug : slugify(e.target.value) || b.slug,
            })
          }
        />
      </Label>

      <Label className="grid gap-2 leading-snug">
        Ссылка /book/
        <Input
          required
          value={b.slug}
          onChange={(e) => {
            setManual(true);
            set({ ...b, slug: e.target.value });
          }}
        />
      </Label>

      <details>
        <summary>Параметры записи · {b.zone}</summary>

        <Label className="grid gap-2 leading-snug">
          Часовой пояс
          <NativeSelect
            value={b.zone}
            onChange={(e) => set({ ...b, zone: e.target.value })}
          >
            {[
              ...new Set([
                b.zone,
                "UTC",
                ...Intl.supportedValuesOf("timeZone"),
              ]),
            ].map((z) => (
              <NativeSelectOption key={z}>{z}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Label>

        <Label className="grid gap-2 leading-snug">
          На сколько дней открыть запись
          <Input
            type="number"
            min="1"
            max="365"
            required
            value={b.days || ""}
            onChange={(e) => set({ ...b, days: +e.target.value })}
          />
        </Label>

        <Label className="grid gap-2 leading-snug">
          Минимум минут до начала
          <Input
            type="number"
            min="0"
            max="10080"
            required
            value={b.lead}
            onChange={(e) => set({ ...b, lead: +e.target.value })}
          />
        </Label>
      </details>

      <h3>Рабочая неделя · 60 минут</h3>

      <div>{["1", "2", "3", "4", "5", "6", "0"].map(day)}</div>

      <h3>Исключения</h3>

      <small>
        Добавьте дату, чтобы сделать её выходным или задать особые часы.
      </small>

      <div className="row">
        <Input
          aria-label="Дата исключения"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />

        <Button
          variant="outline"
          type="button"
          disabled={!date || !!b.schedule[date]}
          onClick={() => set({ ...b, schedule: { ...b.schedule, [date]: [] } })}
        >
          Добавить
        </Button>
      </div>

      {Object.keys(b.schedule)
        .filter((k) => k.includes("-"))
        .map((k) => (
          <div key={k}>
            {day(k)}

            <Button
              variant="outline"
              type="button"
              onClick={() => {
                const schedule = { ...b.schedule };

                delete schedule[k];
                set({ ...b, schedule });
              }}
            >
              Вернуть шаблон
            </Button>
          </div>
        ))}

      <Button
        variant="default"
        size="lg"
        className="h-11 text-base"
        disabled={save.isPending}
      >
        Сохранить расписание
      </Button>
    </form>
  );
};
