import "./style.css";

export const metadata = { title: "Slotly · Онлайн-запись" };

/** Общая оболочка приложения. */
const Layout = (props: { children: React.ReactNode }) => (
  <html lang="ru">
    <body>{props.children}</body>
  </html>
);

export default Layout;
