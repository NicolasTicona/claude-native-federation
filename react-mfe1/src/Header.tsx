import React from "react";

interface HeaderProps {
  username?: string;
  theme?: "light" | "dark";
}

export default function Header({ username = "Guest", theme = "light" }: HeaderProps) {
  return (
    <header
      style={{
        background: theme === "dark" ? "#1e293b" : "#2563eb",
        color: "white",
        padding: "1rem 2rem",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <h1 style={{ margin: 0 }}>Header (React MFE)</h1>
      <span>Welcome, {username}</span>
    </header>
  );
}
