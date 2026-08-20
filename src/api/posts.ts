import type { Comment, TravelPost } from "../types";
import { clearSession, loadSession } from "../auth";
import { ApiError, apiBaseUrl, apiRequest, toQueryString } from "./client";

export interface PostFilters {
  category?: string | null;
  destination?: string | null;
  search?: string | null;
}

export interface CreatePostInput {
  title: string;
  content: string;
  location: string;
  destination: string;
  category: string;
  coverImage: string;
  imageUrls?: string[];
  isRecruiting?: boolean;
  tripStartDate?: string;
  tripPeopleLimit?: string;
  tripBudget?: string;
  tripPreference?: string;
}

type ApiComment = {
  id: string;
  postId?: string;
  content: string;
  createdAt: string;
  authorName?: string;
  authorAvatar?: string;
  user?: {
    name?: string;
    nickname?: string;
    avatar?: string;
  };
};

function normalizePost(post: TravelPost & { destination?: string }) {
  return {
    ...post,
    images: post.images?.length ? post.images : [post.coverImage].filter(Boolean),
    isRecruiting: Boolean(post.isRecruiting),
    tripStartDate: post.tripStartDate ?? "",
    tripPeopleLimit: post.tripPeopleLimit ?? "",
    tripBudget: post.tripBudget ?? "",
    tripPreference: post.tripPreference ?? "",
    destinationId: post.destinationId || post.destination || ""
  };
}

function normalizeComment(comment: ApiComment, postId: string): Comment {
  return {
    id: comment.id,
    postId: comment.postId ?? postId,
    content: comment.content,
    createdAt: comment.createdAt,
    authorName: comment.authorName ?? comment.user?.name ?? comment.user?.nickname ?? "心途用户",
    authorAvatar: comment.authorAvatar ?? comment.user?.avatar ?? ""
  };
}

export async function getPosts(filters: PostFilters = {}) {
  const query = toQueryString({
    category: filters.category && filters.category !== "推荐" ? filters.category : null,
    destination: filters.destination,
    search: filters.search
  });
  const posts = await apiRequest<TravelPost[]>(`/api/posts${query}`);
  return posts.map(normalizePost);
}

export async function getPost(id: string) {
  const post = await apiRequest<TravelPost>(`/api/posts/${id}`);
  return normalizePost(post);
}

export async function createPost(input: CreatePostInput) {
  const post = await apiRequest<TravelPost>("/api/posts", {
    method: "POST",
    body: JSON.stringify(input)
  });
  return normalizePost(post);
}

export async function uploadPostCover(file: File) {
  const session = loadSession();
  const formData = new FormData();
  formData.set("cover", file);

  const response = await fetch(`${apiBaseUrl}/api/posts/cover`, {
    method: "POST",
    headers: {
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {})
    },
    body: formData
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) clearSession();
    const message = typeof data?.error === "string" ? data.error : "封面上传失败。";
    throw new ApiError(response.status, message);
  }

  return data as { coverImage: string };
}

export async function uploadPostImages(files: File[]) {
  const session = loadSession();
  const formData = new FormData();
  files.forEach((file) => formData.append("images", file));

  const response = await fetch(`${apiBaseUrl}/api/posts/images`, {
    method: "POST",
    headers: {
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {})
    },
    body: formData
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) clearSession();
    const message = typeof data?.error === "string" ? data.error : "图片上传失败。";
    throw new ApiError(response.status, message);
  }

  return data as { images: string[]; coverImage: string };
}

export async function updatePost(id: string, input: Partial<CreatePostInput>) {
  const post = await apiRequest<TravelPost>(`/api/posts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
  return normalizePost(post);
}

export function deletePost(id: string) {
  return apiRequest<{ ok: true }>(`/api/posts/${id}`, { method: "DELETE" });
}

export async function getComments(postId: string) {
  const comments = await apiRequest<ApiComment[]>(`/api/posts/${postId}/comments`);
  return comments.map((comment) => normalizeComment(comment, postId));
}

export async function createComment(postId: string, content: string) {
  const comment = await apiRequest<ApiComment>(`/api/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify({ content })
  });
  return normalizeComment(comment, postId);
}

export function likePost(id: string) {
  return apiRequest<{ ok: true }>(`/api/posts/${id}/like`, { method: "POST" });
}

export function unlikePost(id: string) {
  return apiRequest<{ ok: true }>(`/api/posts/${id}/like`, { method: "DELETE" });
}

export function collectPost(id: string) {
  return apiRequest<{ ok: true }>(`/api/posts/${id}/collect`, { method: "POST" });
}

export function uncollectPost(id: string) {
  return apiRequest<{ ok: true }>(`/api/posts/${id}/collect`, { method: "DELETE" });
}
