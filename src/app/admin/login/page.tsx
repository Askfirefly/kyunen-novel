"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const res = await fetch("/api/auth/login", { method: "POST", body: JSON.stringify({ password }), headers: { "Content-Type": "application/json" } });
    if (res.ok) {
      router.push("/admin");
    } else {
      setError("密码错误");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
      <form onSubmit={handleSubmit} className="w-full max-w-sm px-6 py-12">
        <h1 className="text-2xl font-bold text-center mb-8">管理后台</h1>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="输入密码"
          className="w-full px-4 py-3 rounded-lg border border-[var(--border)] bg-transparent text-[var(--foreground)] text-center text-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoFocus
        />
        {error && <p className="text-red-500 text-sm text-center mb-4">{error}</p>}
        <button
          type="submit"
          className="w-full py-3 rounded-lg bg-[var(--foreground)] text-[var(--background)] font-medium hover:opacity-80 transition-opacity"
        >
          登录
        </button>
      </form>
    </div>
  );
}
