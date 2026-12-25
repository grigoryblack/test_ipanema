import { redirect } from "next/navigation";
import { current } from "@/server/modules/bookings/bookings.repository";
import { Screen } from "@/views/screen";

export const metadata = { title: "Вход · Slotly" };

/** Показывает форму входа только гостям. */
const LoginPage = async () => {
  if (await current()) redirect("/main");

  return <Screen initial={null} />;
};

export default LoginPage;
