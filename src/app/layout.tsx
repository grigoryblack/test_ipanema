import { Toaster } from "@/shared/ui/toast";
import "./style.css";

export const metadata = { title: "Slotly · Онлайн-запись" };

/** Общая оболочка приложения. */
const Layout = (props: { children: React.ReactNode }) => (
  <html lang="ru">
    <body>
      {props.children}

      <Toaster />
    </body>
  </html>
);

export default Layout;
