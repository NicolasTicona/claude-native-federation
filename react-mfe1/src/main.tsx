import React from "react";
import ReactDOM from "react-dom/client";
import "./HeaderElement";
import Header from "./Header";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Header username="Dev User" theme="light" />
  </React.StrictMode>
);
