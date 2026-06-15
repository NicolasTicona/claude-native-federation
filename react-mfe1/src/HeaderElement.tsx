import React from "react";
import ReactDOM from "react-dom/client";
import Header from "./Header";

class HeaderElement extends HTMLElement {
  private _root: ReturnType<typeof ReactDOM.createRoot> | null = null;

  static get observedAttributes() {
    return ["username", "theme"];
  }

  connectedCallback() {
    const mount = document.createElement("div");
    this.appendChild(mount);
    this._root = ReactDOM.createRoot(mount);
    this._render();
  }

  attributeChangedCallback() {
    this._render();
  }

  disconnectedCallback() {
    this._root?.unmount();
    this._root = null;
  }

  private _render() {
    const username = this.getAttribute("username") ?? undefined;
    const theme = (this.getAttribute("theme") ?? "light") as "light" | "dark";
    this._root?.render(
      <React.StrictMode>
        <Header username={username} theme={theme} />
      </React.StrictMode>
    );
  }
}

if (!customElements.get("react-header")) {
  customElements.define("react-header", HeaderElement);
}

export { HeaderElement };
