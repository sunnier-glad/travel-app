import { Bookmark, Bot, Camera, Edit3, FileText, LogOut, Mail, PenLine, ShieldCheck, X } from "lucide-react";
import type { ChangeEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CheckinTimeline } from "../components/CheckinTimeline";
import { DatePickerModal, formatDateValueLabel } from "../components/DatePickerModal";
import { EmptyState } from "../components/EmptyState";
import { useBackLayer } from "../navigation/useBackLayer";
import type { Checkin, CheckinInput, Draft, TravelPlan, TravelPost, UserProfile } from "../types";
import { isValidEmailFormat } from "../utils/authEmailMemory";
import { fallbackAvatarImage, getDisplayAvatar } from "../utils/mediaUrl";

const fallbackTravelImage =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80";

export function ProfileScreen({
  profile,
  currentEmail,
  userId,
  posts,
  travelPlans,
  checkins,
  draft,
  onUpdateProfile,
  onUpdateAvatar,
  onSendChangeEmailCode,
  onChangeEmail,
  onLogout,
  onOpenPost,
  onGoPublish,
  onAddCheckin,
  onUpdateCheckin,
  onDeleteCheckin
}: {
  profile: UserProfile;
  currentEmail: string;
  userId: string;
  posts: TravelPost[];
  travelPlans: TravelPlan[];
  checkins: Checkin[];
  draft: Draft;
  onUpdateProfile: (profile: UserProfile) => Promise<void> | void;
  onUpdateAvatar: (file: File) => Promise<void> | void;
  onSendChangeEmailCode: (newEmail: string) => Promise<void> | void;
  onChangeEmail: (input: { newEmail: string; verificationCode: string }) => Promise<void> | void;
  onLogout: () => void;
  onOpenPost: (post: TravelPost) => void;
  onGoPublish: () => void;
  onAddCheckin: (input: CheckinInput) => Promise<void>;
  onUpdateCheckin: (id: string, input: CheckinInput) => Promise<void>;
  onDeleteCheckin: (id: string) => Promise<void>;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [birthday, setBirthday] = useState(profile.birthday);
  const [hobbies, setHobbies] = useState(profile.hobbies);
  const [status, setStatus] = useState("");
  const [modalStatus, setModalStatus] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isBirthdayPickerOpen, setIsBirthdayPickerOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailStatus, setEmailStatus] = useState("");
  const [isSendingEmailCode, setIsSendingEmailCode] = useState(false);
  const [isChangingEmail, setIsChangingEmail] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<TravelPlan | null>(null);

  useBackLayer("profile-ai-plan", Boolean(selectedPlan), () => setSelectedPlan(null), 80);
  useBackLayer("profile-birthday-picker", isBirthdayPickerOpen, () => setIsBirthdayPickerOpen(false), 75);
  useBackLayer("profile-email", isEmailModalOpen, () => setIsEmailModalOpen(false), 72);
  useBackLayer("profile-edit", isEditing, () => setIsEditing(false), 70);

  useEffect(() => {
    setName(profile.name);
    setBio(profile.bio);
    setBirthday(profile.birthday);
    setHobbies(profile.hobbies);
  }, [profile]);

  const publishedPosts = useMemo(() => posts.filter((post) => post.author.id === userId), [posts, userId]);
  const collectedPosts = useMemo(() => posts.filter((post) => post.collected), [posts]);
  const hasDraft = Boolean(draft.title.trim() || draft.content.trim() || draft.location.trim());

  const openEditor = () => {
    setName(profile.name);
    setBio(profile.bio);
    setBirthday(profile.birthday);
    setHobbies(profile.hobbies);
    setModalStatus("");
    setIsEditing(true);
  };

  const saveProfile = async () => {
    setIsSaving(true);
    setModalStatus("");
    try {
      await onUpdateProfile({
        name: name.trim() || profile.name,
        avatar: profile.avatar,
        bio: bio.trim(),
        birthday,
        hobbies: hobbies.trim()
      });
      setStatus("资料已保存。");
      setIsEditing(false);
    } catch (error) {
      setModalStatus(error instanceof Error ? error.message : "保存资料失败。");
    } finally {
      setIsSaving(false);
    }
  };

  const openEmailEditor = () => {
    setNewEmail("");
    setEmailCode("");
    setEmailStatus("");
    setIsEmailModalOpen(true);
  };

  const sendEmailCode = async () => {
    const normalizedEmail = newEmail.trim();
    setEmailStatus("");
    if (!isValidEmailFormat(normalizedEmail)) {
      setEmailStatus("请输入正确的邮箱格式。");
      return;
    }
    if (normalizedEmail.toLowerCase() === currentEmail.trim().toLowerCase()) {
      setEmailStatus("新邮箱不能和当前邮箱相同。");
      return;
    }

    setIsSendingEmailCode(true);
    try {
      await onSendChangeEmailCode(normalizedEmail);
      setEmailStatus("验证码已发送，请查收新邮箱。");
    } catch (error) {
      setEmailStatus(error instanceof Error ? error.message : "验证码发送失败。");
    } finally {
      setIsSendingEmailCode(false);
    }
  };

  const saveEmail = async () => {
    const normalizedEmail = newEmail.trim();
    const code = emailCode.trim();
    setEmailStatus("");
    if (!isValidEmailFormat(normalizedEmail)) {
      setEmailStatus("请输入正确的邮箱格式。");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setEmailStatus("请输入 6 位邮箱验证码。");
      return;
    }

    setIsChangingEmail(true);
    try {
      await onChangeEmail({ newEmail: normalizedEmail, verificationCode: code });
      setStatus("绑定邮箱已更新。");
      setIsEmailModalOpen(false);
    } catch (error) {
      setEmailStatus(error instanceof Error ? error.message : "邮箱修改失败。");
    } finally {
      setIsChangingEmail(false);
    }
  };

  const openBirthdayPicker = () => {
    setIsBirthdayPickerOpen(true);
  };

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isUploadingAvatar) return;

    setIsUploadingAvatar(true);
    setStatus("正在上传头像。");
    try {
      await onUpdateAvatar(file);
      setStatus("头像已更新。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "头像上传失败。");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  return (
    <main className="safe-page">
      <header className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">我的</p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-950">个人中心</h1>
        </div>
        <button
          type="button"
          onClick={onLogout}
          aria-label="退出登录"
          className="grid h-11 w-11 place-items-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      <section className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingAvatar}
            aria-label="更换头像"
            className="relative h-20 w-20 shrink-0 rounded-full ring-4 ring-slate-100 transition active:scale-95 disabled:opacity-70"
          >
            <img
              src={getDisplayAvatar(profile.avatar)}
              alt={profile.name}
              onError={(event) => {
                event.currentTarget.src = fallbackAvatarImage;
              }}
              className="h-full w-full rounded-full object-cover"
            />
            <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-slate-950 text-white shadow-md ring-2 ring-white">
              <Camera className="h-4 w-4" />
            </span>
          </button>
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="max-w-full truncate text-xl font-extrabold text-slate-950">{profile.name}</h2>
              <button
                type="button"
                onClick={openEditor}
                className="flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 active:scale-95"
              >
                <Edit3 className="h-3.5 w-3.5" />
                编辑资料
              </button>
            </div>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">{profile.bio || "还没有填写简介。"}</p>
            {profile.hobbies ? <p className="mt-2 truncate text-xs font-semibold text-slate-400">爱好：{profile.hobbies}</p> : null}
            <div className="mt-3 flex min-w-0 items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2">
              <Mail className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-500">{currentEmail}</span>
              <button
                type="button"
                onClick={openEmailEditor}
                className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 active:scale-95"
              >
                修改邮箱
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-lg font-extrabold text-slate-950">{publishedPosts.length}</p>
            <p className="text-xs font-semibold text-slate-400">发布</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-lg font-extrabold text-slate-950">{collectedPosts.length}</p>
            <p className="text-xs font-semibold text-slate-400">收藏</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-lg font-extrabold text-slate-950">{hasDraft ? "1" : "0"}</p>
            <p className="text-xs font-semibold text-slate-400">草稿</p>
          </div>
        </div>
      </section>

      {status ? <div className="mt-4 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold leading-relaxed text-white">{status}</div> : null}

      <div className="mt-4">
        <CheckinTimeline
          checkins={checkins}
          onAdd={onAddCheckin}
          onUpdate={onUpdateCheckin}
          onDelete={onDeleteCheckin}
        />
      </div>

      <section className="mt-4 rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="mb-3 flex items-center gap-2">
          <Bot className="h-5 w-5 text-slate-500" />
          <h2 className="text-base font-bold text-slate-950">我的 AI 方案</h2>
        </div>
        {travelPlans.length === 0 ? (
          <p className="rounded-[22px] bg-slate-50 p-4 text-sm font-semibold leading-relaxed text-slate-400">
            暂无保存的旅行方案，去 AI 分析生成后可以保存到这里。
          </p>
        ) : (
          <div className="space-y-3">
            {travelPlans.slice(0, 4).map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlan(plan)}
                className="w-full rounded-[22px] bg-slate-50 p-4 text-left active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="line-clamp-1 text-sm font-extrabold text-slate-950">{plan.title}</h3>
                    <p className="mt-1 text-xs font-semibold text-slate-400">
                      {plan.fromCity || "出发城市"} → {plan.destination} · {plan.days}天
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-500 ring-1 ring-slate-200">
                    {plan.budget || "预算"}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">{plan.summary}</p>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="mt-4 rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PenLine className="h-5 w-5 text-slate-500" />
            <h2 className="text-base font-bold text-slate-950">草稿</h2>
          </div>
          <button type="button" onClick={onGoPublish} className="text-sm font-bold text-slate-900">
            继续编辑
          </button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          {hasDraft ? `${draft.title || "未命名草稿"}，保存于 ${draft.updatedAt || "最近"}` : "暂无草稿。"}
        </p>
      </section>

      <section className="mt-5">
        <div className="mb-3 flex items-center gap-2">
          <FileText className="h-5 w-5 text-slate-500" />
          <h2 className="text-base font-bold text-slate-950">我的发布</h2>
        </div>
        {publishedPosts.length === 0 ? (
          <EmptyState title="暂无发布" description="你发布的旅行笔记会出现在这里。" />
        ) : (
          <div className="space-y-3">
            {publishedPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPost(post)}
                className="flex w-full gap-3 rounded-[22px] bg-white p-3 text-left shadow-sm ring-1 ring-slate-200 active:scale-[0.99]"
              >
                <img src={post.images?.[0] || post.coverImage || fallbackTravelImage} alt={post.title} className="h-20 w-20 rounded-2xl object-cover" />
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-950">{post.title}</h3>
                  <p className="mt-2 text-xs text-slate-400">{post.location}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="mt-5">
        <div className="mb-3 flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-slate-500" />
          <h2 className="text-base font-bold text-slate-950">我的收藏</h2>
        </div>
        {collectedPosts.length === 0 ? (
          <EmptyState title="暂无收藏" description="收藏过的旅行笔记会出现在这里。" />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {collectedPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPost(post)}
                className="overflow-hidden rounded-[22px] bg-white text-left shadow-sm ring-1 ring-slate-200 active:scale-[0.99]"
              >
                <img src={post.images?.[0] || post.coverImage || fallbackTravelImage} alt={post.title} className="aspect-square w-full object-cover" />
                <div className="p-3">
                  <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-950">{post.title}</h3>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {isEditing ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/35 px-5 backdrop-blur-sm">
          <section className="w-full max-w-[420px] rounded-[30px] bg-white p-5 shadow-2xl ring-1 ring-slate-200">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-slate-500" />
                <h2 className="text-lg font-extrabold text-slate-950">编辑资料</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                aria-label="关闭编辑资料"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">昵称</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-900 outline-none focus:border-slate-400"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">生日</span>
                <button
                  type="button"
                  onClick={openBirthdayPicker}
                  className="flex h-12 w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm font-semibold text-slate-900 outline-none active:scale-[0.99]"
                >
                  <span className={birthday ? "text-slate-900" : "text-slate-400"}>{formatDateValueLabel(birthday, "选择生日")}</span>
                  <span className="text-slate-400">选择</span>
                </button>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">简介</span>
                <textarea
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  className="h-24 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 outline-none focus:border-slate-400"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">个性爱好</span>
                <textarea
                  value={hobbies}
                  onChange={(event) => setHobbies(event.target.value)}
                  placeholder="例如：城市漫步、摄影、海岛旅行"
                  className="h-20 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 outline-none focus:border-slate-400"
                />
              </label>
            </div>

            {modalStatus ? <div className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{modalStatus}</div> : null}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setIsEditing(false)} className="ios-button bg-slate-100 text-slate-800">
                取消
              </button>
              <button type="button" onClick={saveProfile} disabled={isSaving} className="ios-button bg-slate-950 text-white disabled:bg-slate-300">
                保存
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {isEmailModalOpen ? (
        <div className="fixed inset-0 z-[65] grid place-items-center bg-slate-950/35 px-5 backdrop-blur-sm">
          <section className="w-full max-w-[420px] rounded-[30px] bg-white p-5 shadow-2xl ring-1 ring-slate-200">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-slate-500" />
                <h2 className="text-lg font-extrabold text-slate-950">修改邮箱</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsEmailModalOpen(false)}
                aria-label="关闭修改邮箱"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-[22px] bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-400">当前邮箱</p>
              <p className="mt-1 truncate text-sm font-bold text-slate-700">{currentEmail}</p>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">新邮箱</span>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  placeholder="输入新的绑定邮箱"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-900 outline-none focus:border-slate-400"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">邮箱验证码</span>
                <div className="grid grid-cols-[1fr_126px] gap-2">
                  <div className="relative">
                    <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      value={emailCode}
                      onChange={(event) => setEmailCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="6位验证码"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm font-semibold text-slate-900 outline-none focus:border-slate-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={sendEmailCode}
                    disabled={isSendingEmailCode}
                    className="h-12 rounded-2xl bg-slate-950 px-3 text-sm font-bold text-white disabled:bg-slate-300"
                  >
                    {isSendingEmailCode ? "发送中" : "发送验证码"}
                  </button>
                </div>
              </label>
            </div>

            {emailStatus ? <div className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold leading-relaxed text-slate-600">{emailStatus}</div> : null}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setIsEmailModalOpen(false)} className="ios-button bg-slate-100 text-slate-800">
                取消
              </button>
              <button type="button" onClick={saveEmail} disabled={isChangingEmail} className="ios-button bg-slate-950 text-white disabled:bg-slate-300">
                保存邮箱
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {isBirthdayPickerOpen ? (
        <DatePickerModal
          value={birthday}
          title="选择生日"
          onCancel={() => setIsBirthdayPickerOpen(false)}
          onConfirm={(value) => {
            setBirthday(value);
            setIsBirthdayPickerOpen(false);
          }}
        />
      ) : null}

      {selectedPlan ? (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/40 px-5 backdrop-blur-sm">
          <section className="flex max-h-[82vh] w-full max-w-[420px] flex-col overflow-hidden rounded-[30px] bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-400">AI 方案</p>
                <h2 className="mt-1 text-xl font-extrabold leading-snug text-slate-950">{selectedPlan.title}</h2>
                <p className="mt-2 text-xs font-semibold text-slate-400">
                  {selectedPlan.fromCity || "出发城市"} → {selectedPlan.destination} · {selectedPlan.days}天 · {selectedPlan.people}人
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                aria-label="关闭 AI 方案"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-400">预算</p>
                  <p className="mt-1 text-sm font-extrabold text-slate-950">{selectedPlan.budget || "未填写"}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-400">交通 / 住宿</p>
                  <p className="mt-1 text-sm font-extrabold text-slate-950">
                    {selectedPlan.transport} · {selectedPlan.stay}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-[22px] bg-slate-50 p-4">
                <h3 className="text-sm font-extrabold text-slate-950">方案总结</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{selectedPlan.summary}</p>
              </div>

              <div className="mt-4 space-y-3">
                {selectedPlan.itinerary.map((day) => (
                  <div key={day.title} className="rounded-[22px] bg-slate-50 p-4">
                    <h3 className="text-sm font-extrabold text-slate-950">{day.title}</h3>
                    <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-600">
                      {day.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {selectedPlan.preferences.length ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedPlan.preferences.map((preference) => (
                    <span key={preference} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-500">
                      {preference}
                    </span>
                  ))}
                </div>
              ) : null}

              {selectedPlan.references.length ? (
                <div className="mt-4">
                  <h3 className="mb-2 text-xs font-bold text-slate-400">参考站内游记</h3>
                  <div className="space-y-2">
                    {selectedPlan.references.map((reference) => (
                      <div key={reference.id} className="rounded-2xl bg-slate-50 px-4 py-3">
                        <p className="line-clamp-1 text-sm font-bold text-slate-950">{reference.title}</p>
                        <p className="mt-1 text-xs font-semibold text-slate-400">{reference.location || reference.destination}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
