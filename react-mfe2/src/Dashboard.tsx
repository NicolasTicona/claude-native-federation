import React, { useEffect, useState } from "react";

interface User {
  id: number;
  name: string;
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      setUser((e as CustomEvent<User>).detail);
    };
    window.addEventListener("mfe:user:login", handler);
    return () => window.removeEventListener("mfe:user:login", handler);
  }, []);

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h2>Dashboard (React MFE)</h2>
      {user ? (
        <p>Logged in as: <strong>{user.name}</strong> (id: {user.id})</p>
      ) : (
        <p style={{ color: "#94a3b8" }}>No user logged in yet. Try the event bus button in the shell.</p>
      )}
      <div
        style={{
          marginTop: "1rem",
          padding: "1rem",
          background: "#f1f5f9",
          borderRadius: "8px",
        }}
      >
        <p>This component is a React MFE loaded into an Angular shell via Native Federation.</p>
      </div>
    </div>
  );
}
