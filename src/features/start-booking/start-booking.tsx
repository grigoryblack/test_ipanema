import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { CalendarPlus } from "lucide-react";

import { Button } from "@/shared/ui/button/button";
import { Input } from "@/shared/ui/input/input";
import { Label } from "@/shared/ui/label/label";
import type { StartBookingProps } from "./start-booking.types";
import { api } from "@/shared/lib/api";
import { calendarSlug } from "./start-booking.utils";

/** Открывает знакомые календари или проверяет ссылку от администратора. */
export const StartBooking = (props: StartBookingProps) => {
  const { user } = props;

  const router = useRouter();

  const [open, setOpen] = useState(false);

  const [link, setLink] = useState("");

  const calendars = new Map(
    [...user.visits, ...user.businesses].map(({ slug, name }) => [
      slug,
      name || slug,
    ]),
  );

  const lookup = useMutation({
    mutationFn: async () => {
      const slug = calendarSlug(link);

      if (!slug)
        throw new Error("Укажите ссылку вида /book/studio или код studio");

      await api("calendar?slug=" + slug);

      router.push("/book/" + slug);
    },
  });

  return (
    <div className="grid gap-4">
      <div className="row">
        <h3 className="mt-0">Мои записи</h3>

        <Button aria-expanded={open} onClick={() => setOpen(!open)}>
          <CalendarPlus /> {open ? "Закрыть" : "Записаться"}
        </Button>
      </div>

      {open && (
        <form
          className="rounded-xl border p-4"
          onSubmit={(event) => {
            event.preventDefault();

            lookup.mutate();
          }}
        >
          {calendars.size > 0 && (
            <div className="flex flex-wrap gap-2">
              {[...calendars].map(([slug, name]) => (
                <Button
                  type="button"
                  variant="outline"
                  key={slug}
                  onClick={() => router.push("/book/" + slug)}
                >
                  {name}
                </Button>
              ))}
            </div>
          )}

          <Label className="grid gap-2 leading-snug">
            Ссылка или код календаря от администратора
            <Input
              required
              value={link}
              placeholder="/book/studio"
              onChange={(event) => setLink(event.target.value)}
            />
          </Label>

          {lookup.error && <p role="alert">{lookup.error.message}</p>}

          <Button disabled={lookup.isPending}>Открыть календарь</Button>
        </form>
      )}
    </div>
  );
};
