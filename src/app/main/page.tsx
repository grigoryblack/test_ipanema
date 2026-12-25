import { redirect } from "next/navigation";
import { account } from "@/server/modules/bookings/bookings.repository";
import { Screen } from "@/views/screen";

export const metadata = { title: "Личный кабинет · Slotly" };

/** Проверяет сессию до передачи данных кабинета в браузер. */
const MainPage = async () => {
  const user = await account();

  if (!user) redirect("/login");

  return <Screen initial={user} />;
};

export default MainPage;
