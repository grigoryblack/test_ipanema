import { notFound } from "next/navigation";
import { Screen } from "@/views/screen";
import {
  account,
  calendar,
} from "@/server/modules/bookings/bookings.repository";

/** Выдаёт публичный календарь по уникальной ссылке. */
const Page = async (props: { params: Promise<{ slug: string }> }) => {
  const { slug } = await props.params;

  const [initial, data] = await Promise.all([account(), calendar(slug)]);

  if (!data) notFound();

  return <Screen initial={initial} calendar={data} />;
};

export default Page;
