import { KeyRound, LogIn, Mail, ShieldCheck, UserPlus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { login, register, resetPassword, sendPasswordResetCode, sendRegisterCode } from "../api/auth";
import type { AuthSession } from "../types";
import { isValidEmailFormat, loadRememberedAuthEmail } from "../utils/authEmailMemory";

const DEFAULT_LOGIN_EMAIL = "demo@xintu.local";
const CODE_COOLDOWN_SECONDS = 60;
const authBackgroundImage =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80";

export function AuthScreen({ onAuthed }: { onAuthed: (session: AuthSession) => void }) {
  const rememberedEmail = useMemo(() => loadRememberedAuthEmail() || DEFAULT_LOGIN_EMAIL, []);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState(rememberedEmail);
  const [password, setPassword] = useState("password123");
  const [nickname, setNickname] = useState("心途用户");
  const [verificationCode, setVerificationCode] = useState("");
  const [error, setError] = useState("");
  const [emailHint, setEmailHint] = useState("");
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [codeCooldown, setCodeCooldown] = useState(0);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(rememberedEmail);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetStatus, setResetStatus] = useState("");
  const [isSendingResetCode, setIsSendingResetCode] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetCodeCooldown, setResetCodeCooldown] = useState(0);

  useEffect(() => {
    if (codeCooldown <= 0) return;
    const timer = window.setTimeout(() => setCodeCooldown((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [codeCooldown]);

  useEffect(() => {
    if (resetCodeCooldown <= 0) return;
    const timer = window.setTimeout(() => setResetCodeCooldown((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resetCodeCooldown]);

  const normalizedEmail = email.trim();
  const normalizedResetEmail = resetEmail.trim();

  const validateEmail = () => {
    if (!normalizedEmail) {
      setEmailHint("请输入邮箱。");
      return false;
    }
    if (!isValidEmailFormat(normalizedEmail)) {
      setEmailHint("请输入正确的邮箱格式。");
      return false;
    }
    setEmailHint("");
    return true;
  };

  const validateResetEmail = () => {
    if (!normalizedResetEmail) {
      setResetError("请输入邮箱。");
      return false;
    }
    if (!isValidEmailFormat(normalizedResetEmail)) {
      setResetError("请输入正确的邮箱格式。");
      return false;
    }
    return true;
  };

  const handleSendCode = async () => {
    setError("");
    setStatus("");
    if (!validateEmail()) return;

    setIsSendingCode(true);
    try {
      await sendRegisterCode(normalizedEmail);
      setStatus("验证码已发送，请查看邮箱。");
      setCodeCooldown(CODE_COOLDOWN_SECONDS);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "验证码发送失败。");
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleSendResetCode = async () => {
    setResetError("");
    setResetStatus("");
    if (!validateResetEmail()) return;

    setIsSendingResetCode(true);
    try {
      await sendPasswordResetCode(normalizedResetEmail);
      setResetStatus("重置验证码已发送，请查看邮箱。");
      setResetCodeCooldown(CODE_COOLDOWN_SECONDS);
    } catch (requestError) {
      setResetError(requestError instanceof Error ? requestError.message : "验证码发送失败。");
    } finally {
      setIsSendingResetCode(false);
    }
  };

  const submit = async () => {
    setError("");
    setStatus("");
    if (!validateEmail()) return;
    if (!password.trim()) {
      setError("请输入密码。");
      return;
    }
    if (mode === "register" && !verificationCode.trim()) {
      setError("请输入邮箱验证码。");
      return;
    }

    setIsSubmitting(true);
    try {
      const session =
        mode === "login"
          ? await login({ email: normalizedEmail, password })
          : await register({
              email: normalizedEmail,
              password,
              nickname: nickname.trim() || "心途用户",
              verificationCode: verificationCode.trim()
            });
      onAuthed(session);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : mode === "login" ? "登录失败。" : "注册失败。");
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitPasswordReset = async () => {
    setResetError("");
    setResetStatus("");

    if (!validateResetEmail()) return;
    if (!resetCode.trim()) {
      setResetError("请输入邮箱验证码。");
      return;
    }
    if (!newPassword.trim()) {
      setResetError("请输入新密码。");
      return;
    }
    if (!confirmPassword.trim()) {
      setResetError("请再次输入新密码。");
      return;
    }

    setIsResettingPassword(true);
    try {
      await resetPassword({
        email: normalizedResetEmail,
        verificationCode: resetCode.trim(),
        newPassword,
        confirmPassword
      });
      setResetStatus("密码已重置，请使用新密码登录。");
      setPassword(newPassword);
      setEmail(normalizedResetEmail);
      window.setTimeout(() => {
        setIsResetOpen(false);
        setResetCode("");
        setNewPassword("");
        setConfirmPassword("");
        setResetError("");
        setResetStatus("");
      }, 900);
    } catch (requestError) {
      setResetError(requestError instanceof Error ? requestError.message : "密码重置失败。");
    } finally {
      setIsResettingPassword(false);
    }
  };

  const openResetModal = () => {
    setResetEmail(normalizedEmail || rememberedEmail || DEFAULT_LOGIN_EMAIL);
    setResetCode("");
    setNewPassword("");
    setConfirmPassword("");
    setResetError("");
    setResetStatus("");
    setIsResetOpen(true);
  };

  const closeResetModal = () => {
    setIsResetOpen(false);
    setResetError("");
    setResetStatus("");
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-5 py-10">
      <img
        src={authBackgroundImage}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-45"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.28),transparent_34%),linear-gradient(180deg,rgba(15,23,42,0.15),rgba(15,23,42,0.72))]" />

      <section className="relative z-10 w-full max-w-[420px] rounded-[32px] bg-white/96 p-5 shadow-2xl ring-1 ring-white/40 backdrop-blur-sm">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">XINTU</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-950">{mode === "login" ? "登录心途" : "创建账号"}</h1>
        <p className="mt-2 text-sm font-medium text-slate-500">
          {mode === "login" ? "继续你的旅行记录和灵感收藏。" : "注册后就能发布游记、寻找旅伴和保存旅行计划。"}
        </p>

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
            <div className="flex h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4">
              <Mail className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (emailHint) setEmailHint("");
                }}
                onBlur={validateEmail}
                inputMode="email"
                placeholder="请输入邮箱"
                className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none"
              />
            </div>
            {emailHint ? <p className="mt-2 text-xs font-semibold text-rose-600">{emailHint}</p> : null}
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-400">密码</span>
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              placeholder="请输入密码"
              className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-slate-400"
            />
          </label>

          {mode === "login" ? (
            <button
              type="button"
              onClick={openResetModal}
              className="text-sm font-bold text-slate-500 underline-offset-4 active:underline"
            >
              忘记密码
            </button>
          ) : null}

          {mode === "register" ? (
            <>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">昵称</span>
                <input
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  placeholder="请输入昵称"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-slate-400"
                />
              </label>

              <div className="grid grid-cols-[minmax(0,1fr)_144px] items-end gap-3">
                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-bold text-slate-400">邮箱验证码</span>
                  <div className="flex h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-slate-400" />
                    <input
                      value={verificationCode}
                      onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                      inputMode="numeric"
                      placeholder="6位验证码"
                      className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none"
                    />
                  </div>
                </label>
                <button
                  type="button"
                  onClick={() => void handleSendCode()}
                  disabled={isSendingCode || codeCooldown > 0}
                  className="h-12 min-w-[144px] whitespace-nowrap rounded-2xl bg-slate-950 px-4 text-sm font-bold text-white disabled:bg-slate-300"
                >
                  {isSendingCode ? "发送中..." : codeCooldown > 0 ? `${codeCooldown}s` : "发送验证码"}
                </button>
              </div>
            </>
          ) : null}
        </div>

        {error ? <div className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div> : null}
        {status ? <div className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{status}</div> : null}

        <button
          type="button"
          onClick={() => void submit()}
          disabled={isSubmitting}
          className="ios-button mt-5 flex w-full items-center justify-center gap-2 bg-slate-950 text-white disabled:bg-slate-300"
        >
          {mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          {isSubmitting ? "请稍候..." : mode === "login" ? "登录" : "注册"}
        </button>
      </section>

      {isResetOpen ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/40 px-5 backdrop-blur-sm">
          <section className="w-full max-w-[420px] rounded-[30px] bg-white p-5 shadow-2xl ring-1 ring-slate-200">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">密码找回</p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-950">重置密码</h2>
              </div>
              <button
                type="button"
                onClick={closeResetModal}
                aria-label="关闭忘记密码"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">邮箱</span>
                <div className="flex h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    value={resetEmail}
                    onChange={(event) => setResetEmail(event.target.value)}
                    inputMode="email"
                    placeholder="请输入注册邮箱"
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none"
                  />
                </div>
              </label>

              <div className="grid grid-cols-[minmax(0,1fr)_144px] items-end gap-3">
                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-bold text-slate-400">邮箱验证码</span>
                  <div className="flex h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-slate-400" />
                    <input
                      value={resetCode}
                      onChange={(event) => setResetCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                      inputMode="numeric"
                      placeholder="6位验证码"
                      className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none"
                    />
                  </div>
                </label>
                <button
                  type="button"
                  onClick={() => void handleSendResetCode()}
                  disabled={isSendingResetCode || resetCodeCooldown > 0}
                  className="h-12 min-w-[144px] whitespace-nowrap rounded-2xl bg-slate-950 px-4 text-sm font-bold text-white disabled:bg-slate-300"
                >
                  {isSendingResetCode ? "发送中..." : resetCodeCooldown > 0 ? `${resetCodeCooldown}s` : "发送验证码"}
                </button>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">新密码</span>
                <input
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  type="password"
                  placeholder="请输入新密码"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-slate-400"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">确认新密码</span>
                <input
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  type="password"
                  placeholder="请再次输入新密码"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-slate-400"
                />
              </label>
            </div>

            {resetError ? <div className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{resetError}</div> : null}
            {resetStatus ? <div className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{resetStatus}</div> : null}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={closeResetModal} className="ios-button bg-slate-100 text-slate-700">
                取消
              </button>
              <button
                type="button"
                onClick={() => void submitPasswordReset()}
                disabled={isResettingPassword}
                className="ios-button bg-slate-950 text-white disabled:bg-slate-300"
              >
                {isResettingPassword ? "重置中..." : "确认重置"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
