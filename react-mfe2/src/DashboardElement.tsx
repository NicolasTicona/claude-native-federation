import React from "react";
import ReactDOM from "react-dom/client";
import Dashboard from "./Dashboard";

class DashboardElement extends HTMLElement {
  private _root: ReturnType<typeof ReactDOM.createRoot> | null = null;

  connectedCallback() {
    const mount = document.createElement("div");
    this.appendChild(mount);
    this._root = ReactDOM.createRoot(mount);
    this._root.render(
      <React.StrictMode>
        <Dashboard />
      </React.StrictMode>
    );
  }

  disconnectedCallback() {
    this._root?.unmount();
    this._root = null;
  }
}

if (!customElements.get("react-dashboard")) {
  customElements.define("react-dashboard", DashboardElement);
}

export { DashboardElement };
