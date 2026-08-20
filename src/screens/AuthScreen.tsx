import { LogIn, UserPlus } from "lucide-react";
import { useState } from "react";
import { login, register } from "../api/auth";
import type { AuthSession } from "../types";

export function AuthScreen({ onAuthed }: { onAuthed: (session: AuthSession) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("demo@xintu.local");
  const [password, setPassword] = useState("password123");
  const [nickname, setNickname] = useState("心途用户");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setError("");
    setIsSubmitting(true);
    try {
      const session =
        mode === "login"
          ? await login({ email: email.trim(), password })
          : await register({ email: email.trim(), password, nickname: nickname.trim() || "心途用户" });
      onAuthed(session);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "登录失败。");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="safe-page flex min-h-screen flex-col justify-center">
      <section className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Xintu</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-950">{mode === "login" ? "登录心途" : "创建账号"}</h1>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`h-11 rounded-xl text-sm font-bold ${mode === "login" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}
          >
            登录
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`h-11 rounded-xl text-sm font-bold ${mode === "register" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}
          >
            注册
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-400">邮箱</span>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              inputMode="email"
              className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-slate-400"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-400">密码</span>
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-slate-400"
            />
          </label>
          {mode === "register" ? (
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-400">昵称</span>
              <input
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-slate-400"
              />
            </label>
          ) : null}
        </div>

        {error ? <div className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div> : null}

        <button
          type="button"
          onClick={submit}
          disabled={isSubmitting}
          className="ios-button mt-5 flex w-full items-center justify-center gap-2 bg-slate-950 text-white disabled:bg-slate-300"
        >
          {mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          {isSubmitting ? "请稍候" : mode === "login" ? "登录" : "注册"}
        </button>
      </section>
    </main>
  );
}
