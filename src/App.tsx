import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { changeEmail, getMe, sendChangeEmailCode, updateMe, uploadAvatar } from "./api/auth";
import { ApiError } from "./api/client";
import { deleteDraft, getDrafts, saveDraft as saveDraftApi } from "./api/drafts";
import { acceptFriendRequest, getFriendsOverview, rejectFriendRequest, removeFriend, searchUsersForFriend, sendFriendRequest } from "./api/friends";
import { adjustTripPlan, finishAiGame, generateTripPlan, getAiGameStatus, startAiGame, type AiGameStatus, type AiPlanChatMessage } from "./api/ai";
import { getConversationMessages, getConversations, sendDirectMessage } from "./api/messages";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "./api/notifications";
import {
  collectPost,
  createComment,
  createPost,
  getComments,
  getPost,
  getPosts,
  likePost,
  uncollectPost,
  unlikePost
} from "./api/posts";
import { getTravelPlans, saveTravelPlan } from "./api/travelPlans";
import { getCheckins, createCheckin, updateCheckin, deleteCheckin } from "./api/checkins";
import { acceptTripMateRequest, applyTripMate, getTripMateRequests, rejectTripMateRequest } from "./api/tripMateRequests";
import { clearSession, loadSession, saveSession } from "./auth";
import { BottomNav } from "./components/BottomNav";
import { ChatModal } from "./components/ChatModal";
import { FriendsModal } from "./components/FriendsModal";
import { TripMateRequestsModal } from "./components/TripMateRequestsModal";
import { UpdateDialog } from "./components/UpdateDialog";
import { UserProfileModal } from "./components/UserProfileModal";
import { categories, emptyDraft, initialState } from "./data";
import { useAppUpdate } from "./hooks/useAppUpdate";
import { runTopBackLayer } from "./navigation/backLayerRegistry";
import { getNextBackAction } from "./navigation/appBackNavigation";
import { AiAnalysisScreen, createDefaultAiAnalysisFormState, type AiAnalysisFormState, type AiAnalysisResult } from "./screens/AiAnalysisScreen";
import { AuthScreen } from "./screens/AuthScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { MessagesScreen } from "./screens/MessagesScreen";
import { PostDetailScreen } from "./screens/PostDetailScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { PublishScreen, type PublishPayload } from "./screens/PublishScreen";
import type {
  AppNotification,
  AuthSession,
  Checkin,
  CheckinInput,
  Comment,
  ConversationSummary,
  DirectMessage,
  Draft,
  FriendshipStatus,
  FriendRequestSummary,
  FriendSearchResult,
  FriendsOverview,
  PublicUser,
  TabId,
  TripMateOverview,
  TripMateRequestSummary,
  TravelPost,
  TravelPlan,
  UserProfile
} from "./types";
import { showIncomingMessageNotification } from "./utils/messageNotifications";
import { getMessageBadgeCount } from "./utils/unreadCount";

function profileFromSession(session: AuthSession): UserProfile {
  return {
    name: session.user.nickname,
    avatar: session.user.avatar,
    bio: session.user.bio,
    birthday: session.user.birthday ?? "",
    hobbies: session.user.hobbies ?? ""
  };
}

const emptyFriendsOverview: FriendsOverview = {
  friends: [],
  incomingRequests: [],
  outgoingRequests: []
};

const emptyTripMateOverview: TripMateOverview = {
  received: [],
  sent: [],
  recruitingPosts: []
};

function draftToApiInput(draft: Draft) {
  return {
    id: draft.id,
    title: draft.title,
    content: draft.content,
    location: draft.location,
    destination: draft.destination || draft.destinationId,
    category: draft.category,
    coverImage: draft.coverImage,
    isRecruiting: Boolean(draft.isRecruiting),
    tripStartDate: draft.tripStartDate ?? "",
    tripPeopleLimit: draft.tripPeopleLimit ?? "",
    tripBudget: draft.tripBudget ?? "",
    tripPreference: draft.tripPreference ?? ""
  };
}

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [posts, setPosts] = useState<TravelPost[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [friendsOverview, setFriendsOverview] = useState<FriendsOverview>(emptyFriendsOverview);
  const [tripMateOverview, setTripMateOverview] = useState<TripMateOverview>(emptyTripMateOverview);
  const [friendSearchResults, setFriendSearchResults] = useState<FriendSearchResult[]>([]);
  const [travelPlans, setTravelPlans] = useState<TravelPlan[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [profile, setProfile] = useState<UserProfile>(() => (session ? profileFromSession(session) : initialState.profile));
  const [aiAnalysisForm, setAiAnalysisForm] = useState<AiAnalysisFormState>(() => createDefaultAiAnalysisFormState(initialState.destinations));
  const [aiAnalysisResult, setAiAnalysisResult] = useState<AiAnalysisResult | null>(null);
  const [aiAnalysisStatus, setAiAnalysisStatus] = useState("");
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [isAdjustingPlan, setIsAdjustingPlan] = useState(false);
  const [aiPlanMessages, setAiPlanMessages] = useState<AiPlanChatMessage[]>([]);
  const [aiGameStatus, setAiGameStatus] = useState<AiGameStatus | null>(null);
  const [isLoadingAiGameStatus, setIsLoadingAiGameStatus] = useState(Boolean(session));
  const [isStartingAiGame, setIsStartingAiGame] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>(categories[0]);
  const [activeDestinationId, setActiveDestinationId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(Boolean(session));
  const [pendingPostIds, setPendingPostIds] = useState<Set<string>>(() => new Set());
  const [selectedUser, setSelectedUser] = useState<PublicUser | null>(null);
  const [chatUser, setChatUser] = useState<PublicUser | null>(null);
  const [chatMessages, setChatMessages] = useState<DirectMessage[]>([]);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  const [isTripMatesOpen, setIsTripMatesOpen] = useState(false);
  const [messageToast, setMessageToast] = useState<ConversationSummary | null>(null);
  const knownUnreadMessageIdsRef = useRef<Set<string>>(new Set());
  const appUpdate = useAppUpdate();

  const selectedDestination = useMemo(
    () => initialState.destinations.find((destination) => destination.id === activeDestinationId) ?? null,
    [activeDestinationId]
  );

  const selectedPost = useMemo(() => posts.find((post) => post.id === selectedPostId) ?? null, [selectedPostId, posts]);
  const pendingTripMateCount = tripMateOverview.received.filter((request) => request.status === "pending").length;
  const messageBadgeCount = useMemo(() => getMessageBadgeCount(notifications, conversations) + pendingTripMateCount, [notifications, conversations, pendingTripMateCount]);
  const friendRequestCount = friendsOverview.incomingRequests.length;

  const getUnreadMessageIds = useCallback(
    (items: ConversationSummary[]) =>
      items
        .filter((conversation) => conversation.unreadCount > 0 && conversation.lastMessage && conversation.lastMessage.senderId !== session?.user.id)
        .map((conversation) => conversation.lastMessage!.id),
    [session?.user.id]
  );

  const notifyNewMessages = useCallback(
    (items: ConversationSummary[]) => {
      if (!session) return;
      const nextKnownIds = new Set(knownUnreadMessageIdsRef.current);
      const newUnread = items.filter(
        (conversation) =>
          conversation.unreadCount > 0 &&
          conversation.lastMessage &&
          conversation.lastMessage.senderId !== session.user.id &&
          !knownUnreadMessageIdsRef.current.has(conversation.lastMessage.id)
      );

      newUnread.forEach((conversation) => {
        if (!conversation.lastMessage) return;
        nextKnownIds.add(conversation.lastMessage.id);
        if (chatUser?.id === conversation.otherUser.id) return;
        setMessageToast(conversation);
        window.setTimeout(() => {
          setMessageToast((current) => (current?.lastMessage?.id === conversation.lastMessage?.id ? null : current));
        }, 4200);
        void showIncomingMessageNotification(conversation.otherUser.name, conversation.lastMessage.content);
      });

      knownUnreadMessageIdsRef.current = nextKnownIds;
    },
    [chatUser?.id, session]
  );

  const handleAuthFailure = useCallback(() => {
    clearSession();
    setSession(null);
    setSelectedPostId(null);
    setPosts([]);
    setComments([]);
    setDraft(emptyDraft);
    setNotifications([]);
    setConversations([]);
    setFriendsOverview(emptyFriendsOverview);
    setTripMateOverview(emptyTripMateOverview);
    setFriendSearchResults([]);
    setTravelPlans([]);
    setCheckins([]);
    setAiGameStatus(null);
    setProfile(initialState.profile);
    setSelectedUser(null);
    setChatUser(null);
    setChatMessages([]);
    setIsFriendsOpen(false);
    setIsTripMatesOpen(false);
    setMessageToast(null);
    knownUnreadMessageIdsRef.current = new Set();
  }, []);

  const handleError = useCallback(
    (requestError: unknown) => {
      if (requestError instanceof ApiError && requestError.status === 401) {
        handleAuthFailure();
      }
      setError(requestError instanceof Error ? requestError.message : "网络请求失败。");
    },
    [handleAuthFailure]
  );

  const refreshPosts = useCallback(async () => {
    const nextPosts = await getPosts({
      category: activeCategory === categories[0] ? null : activeCategory,
      destination: selectedDestination?.name ?? null
    });
    setPosts(nextPosts);
  }, [activeCategory, selectedDestination]);

  const refreshSessionData = useCallback(async (currentSession: AuthSession) => {
    setIsLoading(true);
    setIsLoadingAiGameStatus(true);
    setError("");
    try {
      const [me, nextPosts, nextNotifications, nextConversations, nextFriendsOverview, nextTripMateOverview, drafts, plans, nextCheckins, nextAiGameStatus] = await Promise.all([
        getMe(),
        getPosts({
          category: activeCategory === categories[0] ? null : activeCategory,
          destination: selectedDestination?.name ?? null
        }),
        getNotifications(),
        getConversations(),
        getFriendsOverview(),
        getTripMateRequests(),
        getDrafts(),
        getTravelPlans(),
        getCheckins(),
        getAiGameStatus()
      ]);
      const nextSession = { ...currentSession, user: me };
      saveSession(nextSession);
      setSession(nextSession);
      setProfile(profileFromSession(nextSession));
      setPosts(nextPosts);
      setNotifications(nextNotifications);
      setConversations(nextConversations);
      knownUnreadMessageIdsRef.current = new Set(getUnreadMessageIds(nextConversations));
      setFriendsOverview(nextFriendsOverview);
      setTripMateOverview(nextTripMateOverview);
      setDraft(drafts[0] ?? emptyDraft);
      setTravelPlans(plans);
      setCheckins(nextCheckins);
      setAiGameStatus(nextAiGameStatus);
    } catch (requestError) {
      handleError(requestError);
    } finally {
      setIsLoading(false);
      setIsLoadingAiGameStatus(false);
    }
  }, [activeCategory, getUnreadMessageIds, handleError, selectedDestination]);

  const refreshMessageState = useCallback(async () => {
    if (!session) return;
    try {
      const [nextNotifications, nextConversations, nextFriendsOverview, nextTripMateOverview] = await Promise.all([getNotifications(), getConversations(), getFriendsOverview(), getTripMateRequests()]);
      setNotifications(nextNotifications);
      notifyNewMessages(nextConversations);
      setConversations(nextConversations);
      setFriendsOverview(nextFriendsOverview);
      setTripMateOverview(nextTripMateOverview);
    } catch (requestError) {
      handleError(requestError);
    }
  }, [handleError, notifyNewMessages, session]);

  useEffect(() => {
    if (session) void refreshSessionData(session);
  }, [activeCategory, refreshSessionData, selectedDestination, session?.token]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => {
      void refreshMessageState();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [refreshMessageState, session]);

  useEffect(() => {
    if (!selectedPostId) {
      setComments([]);
      return;
    }

    getComments(selectedPostId).then(setComments).catch(handleError);
  }, [handleError, selectedPostId]);

  useEffect(() => {
    if (!session) return;

    let active = true;
    const removePromise = CapacitorApp.addListener("backButton", () => {
      if (!active) return;
      if (runTopBackLayer()) return;

      const action = getNextBackAction({
        hasUpdateDialog: Boolean(appUpdate.update),
        hasMessageToast: Boolean(messageToast?.lastMessage),
        hasChatModal: Boolean(chatUser),
        hasTripMatesModal: isTripMatesOpen,
        hasFriendsModal: isFriendsOpen,
        hasUserProfileModal: Boolean(selectedUser),
        hasSelectedPost: Boolean(selectedPostId),
        activeTab
      });

      if (action === "dismiss-update") {
        appUpdate.dismiss();
        return;
      }
      if (action === "dismiss-toast") {
        setMessageToast(null);
        return;
      }
      if (action === "close-chat") {
        setChatUser(null);
        setChatMessages([]);
        return;
      }
      if (action === "close-tripmates") {
        setIsTripMatesOpen(false);
        return;
      }
      if (action === "close-friends") {
        setIsFriendsOpen(false);
        return;
      }
      if (action === "close-user-profile") {
        setSelectedUser(null);
        return;
      }
      if (action === "close-post") {
        setSelectedPostId(null);
        return;
      }
      void CapacitorApp.exitApp();
    });

    return () => {
      active = false;
      void removePromise.then((listener) => listener.remove());
    };
  }, [
    activeTab,
    appUpdate,
    chatUser,
    isFriendsOpen,
    isTripMatesOpen,
    messageToast,
    selectedPostId,
    selectedUser,
    session
  ]);

  const handleAuthed = (nextSession: AuthSession) => {
    saveSession(nextSession);
    setSession(nextSession);
    setProfile(profileFromSession(nextSession));
  };

  const updatePostState = (postId: string, updater: (post: TravelPost) => TravelPost) => {
    setPosts((current) => current.map((post) => (post.id === postId ? updater(post) : post)));
  };

  const mergePost = (nextPost: TravelPost) => {
    setPosts((current) => {
      const exists = current.some((post) => post.id === nextPost.id);
      return exists ? current.map((post) => (post.id === nextPost.id ? nextPost : post)) : [nextPost, ...current];
    });
  };

  const openPostDetail = async (post: TravelPost) => {
    setError("");
    try {
      const nextPost = await getPost(post.id);
      mergePost(nextPost);
      setSelectedPostId(nextPost.id);
    } catch (requestError) {
      handleError(requestError);
      setSelectedPostId(post.id);
    }
  };

  const runPostAction = async (postId: string, action: () => Promise<void>) => {
    if (pendingPostIds.has(postId)) return;
    setPendingPostIds((current) => new Set(current).add(postId));
    setError("");
    try {
      await action();
    } catch (requestError) {
      handleError(requestError);
    } finally {
      setPendingPostIds((current) => {
        const next = new Set(current);
        next.delete(postId);
        return next;
      });
    }
  };

  const toggleLike = (postId: string) => {
    const post = posts.find((item) => item.id === postId);
    if (!post) return;
    void runPostAction(postId, async () => {
      if (post.liked) {
        await unlikePost(postId);
      } else {
        await likePost(postId);
      }
      updatePostState(postId, (current) => ({
        ...current,
        liked: !current.liked,
        likeCount: current.liked ? Math.max(0, current.likeCount - 1) : current.likeCount + 1
      }));
    });
  };

  const toggleCollect = (postId: string) => {
    const post = posts.find((item) => item.id === postId);
    if (!post) return;
    void runPostAction(postId, async () => {
      if (post.collected) {
        await uncollectPost(postId);
      } else {
        await collectPost(postId);
      }
      updatePostState(postId, (current) => ({ ...current, collected: !current.collected }));
    });
  };

  const saveDraft = async (nextDraft: Draft) => {
    setError("");
    try {
      const savedDraft = await saveDraftApi(draftToApiInput(nextDraft));
      setDraft(savedDraft);
    } catch (requestError) {
      handleError(requestError);
      throw requestError;
    }
  };

  const publishPost = async (payload: PublishPayload) => {
    setError("");
    try {
      await createPost(payload);
      if (draft.id) await deleteDraft(draft.id).catch(() => undefined);
      setDraft(emptyDraft);
      await refreshPosts();
      setSelectedPostId(null);
      setActiveTab("home");
      setActiveCategory(categories[0]);
      setActiveDestinationId(null);
    } catch (requestError) {
      handleError(requestError);
      throw requestError;
    }
  };

  const addComment = async (postId: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    setError("");
    try {
      const comment = await createComment(postId, trimmed);
      setComments((current) => [comment, ...current]);
      updatePostState(postId, (post) => ({ ...post, commentCount: post.commentCount + 1 }));
    } catch (requestError) {
      handleError(requestError);
      throw requestError;
    }
  };

  const updateProfile = async (nextProfile: UserProfile) => {
    setError("");
    try {
      const user = await updateMe({
        nickname: nextProfile.name,
        avatar: nextProfile.avatar,
        bio: nextProfile.bio,
        birthday: nextProfile.birthday,
        hobbies: nextProfile.hobbies
      });
      const nextSession = session ? { ...session, user } : null;
      if (nextSession) {
        saveSession(nextSession);
        setSession(nextSession);
      }
      setProfile({ name: user.nickname, avatar: user.avatar, bio: user.bio, birthday: user.birthday ?? "", hobbies: user.hobbies ?? "" });
    } catch (requestError) {
      handleError(requestError);
      throw requestError;
    }
  };

  const updateAvatar = async (file: File) => {
    setError("");
    try {
      const user = await uploadAvatar(file);
      const nextSession = session ? { ...session, user } : null;
      if (nextSession) {
        saveSession(nextSession);
        setSession(nextSession);
      }
      setProfile({ name: user.nickname, avatar: user.avatar, bio: user.bio, birthday: user.birthday ?? "", hobbies: user.hobbies ?? "" });
    } catch (requestError) {
      handleError(requestError);
      throw requestError;
    }
  };

  const updateEmail = async (input: { newEmail: string; verificationCode: string }) => {
    setError("");
    try {
      const user = await changeEmail(input);
      const nextSession = session ? { ...session, user } : null;
      if (nextSession) {
        saveSession(nextSession);
        setSession(nextSession);
      }
      setProfile({ name: user.nickname, avatar: user.avatar, bio: user.bio, birthday: user.birthday ?? "", hobbies: user.hobbies ?? "" });
    } catch (requestError) {
      handleError(requestError);
      throw requestError;
    }
  };

  const markAllRead = async () => {
    setError("");
    try {
      await markAllNotificationsRead();
      setNotifications((current) => current.map((notification) => ({ ...notification, read: true })));
      setConversations((current) => current.map((conversation) => ({ ...conversation, unreadCount: 0 })));
    } catch (requestError) {
      handleError(requestError);
    }
  };

  const markNotification = async (notification: AppNotification) => {
    if (notification.read) return;
    try {
      await markNotificationRead(notification.id);
      setNotifications((current) => current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)));
    } catch (requestError) {
      handleError(requestError);
    }
  };

  const refreshFriends = async () => {
    setFriendsOverview(await getFriendsOverview());
  };

  const searchFriends = async (query: string) => {
    setFriendSearchResults(await searchUsersForFriend(query));
  };

  const addFriend = async (user: FriendSearchResult) => {
    await sendFriendRequest(user.id);
    await Promise.all([refreshFriends(), searchFriends(user.name)]);
  };

  const acceptFriend = async (request: FriendRequestSummary) => {
    await acceptFriendRequest(request.id);
    await refreshFriends();
  };

  const rejectFriend = async (request: FriendRequestSummary) => {
    await rejectFriendRequest(request.id);
    await refreshFriends();
  };

  const deleteFriend = async (user: PublicUser) => {
    await removeFriend(user.id);
    await refreshFriends();
  };

  const getFriendshipStatus = useCallback(
    (userId: string): FriendshipStatus => {
      if (friendsOverview.friends.some((friend) => friend.id === userId)) return "friends";
      if (friendsOverview.outgoingRequests.some((request) => request.addressee.id === userId)) return "outgoing";
      if (friendsOverview.incomingRequests.some((request) => request.requester.id === userId)) return "incoming";
      return "none";
    },
    [friendsOverview]
  );

  const addFriendFromProfile = async (user: PublicUser) => {
    await sendFriendRequest(user.id);
    await refreshFriends();
  };

  const refreshTripMates = async () => {
    setTripMateOverview(await getTripMateRequests());
  };

  const applyForTripMate = async (postId: string, message: string) => {
    await applyTripMate(postId, message);
    await Promise.all([refreshTripMates(), getNotifications().then(setNotifications)]);
  };

  const acceptTripMate = async (request: TripMateRequestSummary) => {
    await acceptTripMateRequest(request.id);
    await Promise.all([refreshTripMates(), getConversations().then(setConversations)]);
  };

  const rejectTripMate = async (request: TripMateRequestSummary) => {
    await rejectTripMateRequest(request.id);
    await refreshTripMates();
  };

  const openAuthor = (post: TravelPost) => {
    setSelectedUser({
      id: post.author.id,
      name: post.author.name,
      avatar: post.author.avatar,
      bio: post.author.bio
    });
  };

  const openChatForUser = async (user: PublicUser) => {
    setSelectedUser(null);
    setChatUser(user);
    setChatMessages([]);
    const existing = conversations.find((conversation) => conversation.otherUser.id === user.id);
    if (!existing) return;

    try {
      setChatMessages(await getConversationMessages(existing.id));
      setConversations(await getConversations());
    } catch (requestError) {
      handleError(requestError);
    }
  };

  const openConversation = async (conversation: ConversationSummary) => {
    setChatUser(conversation.otherUser);
    try {
      setChatMessages(await getConversationMessages(conversation.id));
      setConversations(await getConversations());
    } catch (requestError) {
      handleError(requestError);
    }
  };

  const sendMessageToChatUser = async (content: string) => {
    if (!chatUser) return;
    try {
      const message = await sendDirectMessage(chatUser.id, content);
      setChatMessages((current) => [...current, message]);
      setConversations(await getConversations());
    } catch (requestError) {
      handleError(requestError);
      throw requestError;
    }
  };

  const searchPosts = async (query: string) => {
    return getPosts({ search: query });
  };

  const addCheckin = async (input: CheckinInput) => {
    const created = await createCheckin(input);
    setCheckins((current) => [created, ...current].sort((a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime()));
  };

  const editCheckin = async (id: string, input: CheckinInput) => {
    const updated = await updateCheckin(id, input);
    setCheckins((current) => current.map((c) => (c.id === id ? updated : c)).sort((a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime()));
  };

  const removeCheckin = async (id: string) => {
    await deleteCheckin(id);
    setCheckins((current) => current.filter((c) => c.id !== id));
  };

  const refreshAiGameStatus = useCallback(async () => {
    if (!session) return;
    setIsLoadingAiGameStatus(true);
    try {
      setAiGameStatus(await getAiGameStatus());
    } catch (requestError) {
      handleError(requestError);
    } finally {
      setIsLoadingAiGameStatus(false);
    }
  }, [handleError, session]);

  const beginAiGame = async () => {
    setIsStartingAiGame(true);
    setError("");
    try {
      const result = await startAiGame();
      setAiGameStatus(result.status);
      return result.round;
    } catch (requestError) {
      handleError(requestError);
      throw requestError;
    } finally {
      setIsStartingAiGame(false);
    }
  };

  const completeAiGame = async (roundId: string, won: boolean, durationMs: number) => {
    try {
      const result = await finishAiGame({ roundId, won, durationMs });
      setAiGameStatus(result.status);
      setAiAnalysisStatus(won ? "小游戏挑战成功，已获得 1 次 AI 分析机会。" : "小游戏挑战结束，这次没有获得 AI 分析机会。");
    } catch (requestError) {
      handleError(requestError);
      await refreshAiGameStatus();
    }
  };

  const createAiPlan = async (form: AiAnalysisFormState) => {
    if ((aiGameStatus?.aiPlanCredits ?? 0) <= 0) {
      setAiAnalysisStatus("AI 分析机会不足，先完成小游戏挑战。");
      return;
    }
    setIsGeneratingPlan(true);
    setAiAnalysisStatus("正在生成旅行方案...");
    try {
      const generated = await generateTripPlan(form);
      const references = generated.references
        .map((reference) => posts.find((post) => post.id === reference.id))
        .filter((post): post is TravelPost => Boolean(post));
      setAiAnalysisResult({
        title: generated.title,
        summary: generated.summary,
        days: generated.days,
        references: references.length ? references : posts.slice(0, 4)
      });
      setAiPlanMessages([]);
      if (generated.aiGameStatus) setAiGameStatus(generated.aiGameStatus);
      else await refreshAiGameStatus();
      setAiAnalysisStatus(generated.message || (generated.usedAi ? "AI 旅行方案已生成。" : "已生成本地参考方案。"));
    } catch (requestError) {
      handleError(requestError);
      setAiAnalysisStatus(requestError instanceof Error ? requestError.message : "生成旅行方案失败。");
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const adjustCurrentAiPlan = async (instruction: string) => {
    if (!aiAnalysisResult) return;

    const trimmed = instruction.trim();
    if (!trimmed) return;

    setIsAdjustingPlan(true);
    setAiAnalysisStatus("正在调整旅行方案...");
    const nextUserMessage: AiPlanChatMessage = { role: "user", content: trimmed };

    try {
      const adjusted = await adjustTripPlan({
        ...aiAnalysisForm,
        instruction: trimmed,
        history: aiPlanMessages,
        currentPlan: {
          title: aiAnalysisResult.title,
          summary: aiAnalysisResult.summary,
          days: aiAnalysisResult.days,
          references: aiAnalysisResult.references.map((post) => ({
            id: post.id,
            title: post.title,
            location: post.location,
            destination: post.destination ?? post.destinationId
          }))
        }
      });

      const references = adjusted.references
        .map((reference) => posts.find((post) => post.id === reference.id))
        .filter((post): post is TravelPost => Boolean(post));
      setAiAnalysisResult({
        title: adjusted.title,
        summary: adjusted.summary,
        days: adjusted.days,
        references: references.length ? references : aiAnalysisResult.references
      });
      setAiPlanMessages((current) => [
        ...current,
        nextUserMessage,
        { role: "assistant", content: adjusted.message || "已根据你的要求调整方案。" }
      ]);
      setAiAnalysisStatus(adjusted.message || "已根据你的要求调整方案。");
    } catch (requestError) {
      handleError(requestError);
      setAiPlanMessages((current) => [...current, nextUserMessage]);
      setAiAnalysisStatus(requestError instanceof Error ? requestError.message : "调整旅行方案失败。");
    } finally {
      setIsAdjustingPlan(false);
    }
  };

  const saveCurrentAiPlan = async () => {
    if (!aiAnalysisResult) return;
    setIsSavingPlan(true);
    setAiAnalysisStatus("");
    try {
      const saved = await saveTravelPlan({
        title: aiAnalysisResult.title,
        destination: aiAnalysisForm.destination,
        fromCity: aiAnalysisForm.fromCity,
        budget: aiAnalysisForm.budget,
        days: Math.max(1, Math.min(10, Number.parseInt(aiAnalysisForm.days, 10) || 3)),
        people: aiAnalysisForm.people,
        transport: aiAnalysisForm.transport,
        stay: aiAnalysisForm.stay,
        preferences: aiAnalysisForm.preferences,
        summary: aiAnalysisResult.summary,
        itinerary: aiAnalysisResult.days,
        references: aiAnalysisResult.references.map((post) => ({
          id: post.id,
          title: post.title,
          location: post.location,
          destination: post.destination ?? post.destinationId
        }))
      });
      setTravelPlans((current) => [saved, ...current.filter((plan) => plan.id !== saved.id)]);
      setAiAnalysisStatus("旅行方案已保存到我的页面。");
    } catch (requestError) {
      handleError(requestError);
      setAiAnalysisStatus(requestError instanceof Error ? requestError.message : "保存旅行方案失败。");
    } finally {
      setIsSavingPlan(false);
    }
  };

  const openDestination = (destinationId: string) => {
    setActiveDestinationId(destinationId);
    setActiveCategory(categories[0]);
    setSelectedPostId(null);
    setActiveTab("home");
  };

  const handleTabChange = (tab: TabId) => {
    setSelectedPostId(null);
    setActiveTab(tab);
  };

  const logout = () => {
    handleAuthFailure();
  };

  const renderScreen = () => {
    if (!session) {
      return <AuthScreen onAuthed={handleAuthed} />;
    }

    if (selectedPost) {
      return (
        <PostDetailScreen
          post={selectedPost}
          comments={comments}
          onBack={() => setSelectedPostId(null)}
          onLike={toggleLike}
          onCollect={toggleCollect}
          onOpenAuthor={openAuthor}
          onAddComment={addComment}
          currentUserId={session.user.id}
          tripMateRequests={tripMateOverview}
          onApplyTripMate={applyForTripMate}
        />
      );
    }

    if (activeTab === "home") {
      return (
        <HomeScreen
          posts={posts}
          destinations={initialState.destinations}
          activeCategory={activeCategory}
          activeDestinationId={activeDestinationId}
          onCategoryChange={(category) => {
            setActiveCategory(category);
            setActiveDestinationId(null);
          }}
          onOpenDestination={openDestination}
          onClearDestination={() => setActiveDestinationId(null)}
          onSearch={searchPosts}
          onOpenPost={(post) => void openPostDetail(post)}
          onOpenAuthor={openAuthor}
          onLike={toggleLike}
          onCollect={toggleCollect}
        />
      );
    }

    if (activeTab === "ai") {
      return (
        <AiAnalysisScreen
          destinations={initialState.destinations}
          posts={posts}
          formState={aiAnalysisForm}
          result={aiAnalysisResult}
          isGenerating={isGeneratingPlan}
          isSavingPlan={isSavingPlan}
          isAdjustingPlan={isAdjustingPlan}
          status={aiAnalysisStatus}
          adjustmentMessages={aiPlanMessages}
          aiGameStatus={aiGameStatus}
          isLoadingAiGameStatus={isLoadingAiGameStatus}
          isStartingAiGame={isStartingAiGame}
          onFormStateChange={setAiAnalysisForm}
          onGenerate={createAiPlan}
          onAdjustPlan={adjustCurrentAiPlan}
          onSavePlan={saveCurrentAiPlan}
          onOpenPost={(post) => void openPostDetail(post)}
          onStartAiGame={beginAiGame}
          onFinishAiGame={completeAiGame}
        />
      );
    }

    if (activeTab === "publish") {
      return <PublishScreen draft={draft} destinations={initialState.destinations} onSaveDraft={saveDraft} onPublish={publishPost} />;
    }

    if (activeTab === "messages") {
      return (
        <MessagesScreen
          notifications={notifications}
          conversations={conversations}
          friendRequestCount={friendRequestCount}
          tripMateRequestCount={pendingTripMateCount}
          onOpenFriends={() => setIsFriendsOpen(true)}
          onOpenTripMates={() => setIsTripMatesOpen(true)}
          onMarkAllRead={markAllRead}
          onOpenNotification={markNotification}
          onOpenConversation={openConversation}
        />
      );
    }

    return (
      <ProfileScreen
        profile={profile}
        currentEmail={session.user.email}
        userId={session.user.id}
        posts={posts}
        travelPlans={travelPlans}
        checkins={checkins}
        draft={draft}
        onUpdateProfile={updateProfile}
        onUpdateAvatar={updateAvatar}
        onSendChangeEmailCode={sendChangeEmailCode}
        onChangeEmail={updateEmail}
        onLogout={logout}
        onOpenPost={(post) => void openPostDetail(post)}
        onGoPublish={() => setActiveTab("publish")}
        onAddCheckin={addCheckin}
        onUpdateCheckin={editCheckin}
        onDeleteCheckin={removeCheckin}
      />
    );
  };

  return (
    <div className="app-shell">
      {error && session ? (
        <div className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+10px)] z-50 mx-auto max-w-[440px] rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-lg">
          {error}
        </div>
      ) : null}
      {messageToast?.lastMessage && session ? (
        <button
          type="button"
          onClick={() => {
            void openConversation(messageToast);
            setMessageToast(null);
            setActiveTab("messages");
          }}
          className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] z-[90] mx-auto flex max-w-[430px] items-center gap-3 rounded-[24px] bg-white p-3 text-left shadow-2xl ring-1 ring-slate-200 active:scale-[0.99]"
        >
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-950 text-sm font-extrabold text-white">
            {messageToast.otherUser.name.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-400">新消息</p>
            <p className="truncate text-sm font-extrabold text-slate-950">{messageToast.otherUser.name}</p>
            <p className="line-clamp-1 text-sm text-slate-500">{messageToast.lastMessage.content}</p>
          </div>
        </button>
      ) : null}
      {isLoading && session ? (
        <div className="safe-page grid min-h-screen place-items-center text-sm font-semibold text-slate-500">加载中...</div>
      ) : (
        renderScreen()
      )}
      {session && !selectedPost ? <BottomNav activeTab={activeTab} onChange={handleTabChange} messageBadgeCount={messageBadgeCount} /> : null}
      {appUpdate.update ? <UpdateDialog update={appUpdate.update} onDismiss={appUpdate.dismiss} /> : null}
      {selectedUser ? (
        <UserProfileModal
          user={selectedUser}
          posts={posts.filter((post) => post.author.id === selectedUser.id)}
          onClose={() => setSelectedUser(null)}
          onMessage={openChatForUser}
          onAddFriend={addFriendFromProfile}
          friendshipStatus={getFriendshipStatus(selectedUser.id)}
          isSelf={selectedUser.id === session.user.id}
          onOpenPost={(post) => {
            setSelectedUser(null);
            void openPostDetail(post);
          }}
        />
      ) : null}
      {session && isFriendsOpen ? (
        <FriendsModal
          overview={friendsOverview}
          searchResults={friendSearchResults}
          onClose={() => setIsFriendsOpen(false)}
          onSearch={searchFriends}
          onSendRequest={addFriend}
          onAcceptRequest={acceptFriend}
          onRejectRequest={rejectFriend}
          onRemoveFriend={deleteFriend}
          onMessage={(user) => {
            setIsFriendsOpen(false);
            void openChatForUser(user);
          }}
        />
      ) : null}
      {session && isTripMatesOpen ? (
        <TripMateRequestsModal
          overview={tripMateOverview}
          currentUserId={session.user.id}
          onClose={() => setIsTripMatesOpen(false)}
          onAccept={acceptTripMate}
          onReject={rejectTripMate}
          onMessage={(user) => {
            setIsTripMatesOpen(false);
            void openChatForUser(user);
          }}
          onOpenPost={(postId) => {
            setIsTripMatesOpen(false);
            setSelectedPostId(postId);
          }}
        />
      ) : null}
      {session && chatUser ? (
        <ChatModal
          currentUserId={session.user.id}
          user={chatUser}
          messages={chatMessages}
          onClose={() => {
            setChatUser(null);
            setChatMessages([]);
          }}
          onSend={sendMessageToChatUser}
        />
      ) : null}
    </div>
  );
}
