"use client";
import dynamic from "next/dynamic";
import "swagger-ui-react/swagger-ui.css";

const SwaggerUI = dynamic(() => import("swagger-ui-react"), { ssr: false });

/** Интерактивная документация локального API. */
const Docs = () => (
  <SwaggerUI {...{ url: "/api/openapi", validatorUrl: null }} />
);

export default Docs;
