import { redirect } from "next/navigation";
import { current } from "@/server/modules/bookings/bookings.repository";

/** Выбирает стартовую страницу по действующей сессии. */
const Page = async () => redirect((await current()) ? "/main" : "/login");

export default Page;
