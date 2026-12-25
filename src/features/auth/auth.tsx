import { Input } from "@/shared/ui/input/input";
import { Label } from "@/shared/ui/label/label";
import { Button } from "@/shared/ui/button/button";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, CalendarCheck, Check, Clock3, Users } from "lucide-react";
import { api } from "@/shared/lib/api";
import { phoneMask } from "./auth.utils";
import type { AuthProps, LoginFields } from "./auth.types";

/** Проверяет телефон и запрашивает профиль только при регистрации. */
export const Auth = (props: AuthProps) => {
  const { done } = props;

  const [profile, setProfile] = useState(false);

  const [phone, setPhone] = useState("");

  const { register, handleSubmit } = useForm<LoginFields>();

  const submit = useMutation({
    mutationFn: async (data: LoginFields) => {
      const result = await api<{ needsName?: boolean }>("login", {
        ...data,
        phone: "+" + phone.replace(/\D/g, ""),
      });

      if (result.needsName) {
        setProfile(true);

        return;
      }

      await done();
    },
  });

  return (
    <form method="post" onSubmit={handleSubmit((data) => submit.mutate(data))}>
      <Label className="grid gap-2 leading-snug">
        Номер телефона
        <Input
          className="h-11 md:text-base"
          type="tel"
          autoComplete="tel"
          placeholder="+7 (___) ___-__-__"
          value={phone}
          required
          minLength={18}
          onChange={(e) => {
            setPhone(phoneMask(e.target.value));
            setProfile(false);
          }}
        />
      </Label>

      <Label className="grid gap-2 leading-snug">
        Код подтверждения
        <Input
          className="h-11 md:text-base"
          {...register("code")}
          inputMode="numeric"
          required
          pattern="[0-9]{4}"
          maxLength={4}
          placeholder="Тестовый код — 0000"
        />
      </Label>

      {profile && (
        <Label className="grid gap-2 leading-snug">
          Имя и фамилия
          <Input
            className="h-11 md:text-base"
            {...register("name")}
            required
            pattern="\S+\s+\S+.*"
            placeholder="Анна Смирнова"
          />
        </Label>
      )}

      {submit.error && <p role="alert">{submit.error.message}</p>}

      <Button
        variant="default"
        size="lg"
        className="h-11 text-base"
        disabled={submit.isPending}
      >
        {profile ? "Создать аккаунт" : "Продолжить"} <ArrowRight size={18} />
      </Button>
    </form>
  );
};

/** Иллюстрация дневного расписания на экране входа. */
export const Preview = () => (
  <aside className="preview" aria-hidden="true">
    <div className="sheet">
      <div className="row">
        <strong>Понедельник, 14 июня</strong>

        <CalendarCheck />
      </div>

      <div className="week">Пн Вт Ср Чт Пт Сб Вс</div>

      <div className="week">
        <b>14</b> 15 16 17 18 19 20
      </div>

      <div className="sample">
        <small>09:00</small>

        <div>
          <Clock3 /> Индивидуальная
        </div>
      </div>

      <div className="sample">
        <small>10:00</small>

        <div>
          <Users /> Групповая · 4 из 6
        </div>
      </div>

      <div className="sample">
        <small>11:00</small>

        <div>Свободное время</div>
      </div>
    </div>

    <div className="toast">
      <Check /> Запись подтверждена
    </div>
  </aside>
);
