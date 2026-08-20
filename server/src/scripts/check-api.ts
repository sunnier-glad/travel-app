const baseUrl = process.env.API_BASE_URL ?? "http://localhost:3001";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${init.method ?? "GET"} ${path} failed: ${response.status} ${JSON.stringify(data)}`);
  }
  return data as T;
}

interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    nickname: string;
  };
}

interface ApiPost {
  id: string;
  title: string;
}

interface AppVersionPayload {
  latestVersionCode?: number;
  latestVersionName?: string;
  minSupportedVersionCode?: number;
  forceUpdate?: boolean;
  apkUrl?: string;
  releaseNotes?: string[];
  publishedAt?: string;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function main() {
  await request("/api/health");

  const versionPayload = await request<AppVersionPayload>("/api/app/version");
  assert(typeof versionPayload.latestVersionCode === "number", "latestVersionCode should be a number");
  assert(typeof versionPayload.latestVersionName === "string", "latestVersionName should be a string");
  assert(
    typeof versionPayload.minSupportedVersionCode === "number",
    "minSupportedVersionCode should be a number"
  );
  assert(typeof versionPayload.forceUpdate === "boolean", "forceUpdate should be a boolean");
  assert(
    typeof versionPayload.apkUrl === "string" && versionPayload.apkUrl.startsWith("http"),
    "apkUrl should be an HTTP URL"
  );
  assert(Array.isArray(versionPayload.releaseNotes), "releaseNotes should be an array");
  assert(typeof versionPayload.publishedAt === "string", "publishedAt should be a string");

  const email = "smoke@xintu.local";
  const password = "password123";
  const auth = await request<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, nickname: "联调用用户" })
  }).catch(() =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    })
  );

  const headers = { Authorization: `Bearer ${auth.token}` };
  await request("/api/me", { headers });

  const createdPost = await request<ApiPost>("/api/posts", {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: `联调旅行笔记 ${Date.now()}`,
      content: "这是一条用于后端接口冒烟验证的旅行笔记，内容会被保存到数据库。",
      location: "上海",
      destination: "上海",
      category: "城市漫步",
      coverImage: "https://images.unsplash.com/photo-1538428494232-9c0d8a3ab403?auto=format&fit=crop&w=1200&q=80"
    })
  });

  const posts = await request<ApiPost[]>("/api/posts", { headers });
  if (!posts.some((post) => post.id === createdPost.id)) {
    throw new Error("created post was not returned by list endpoint");
  }

  await request(`/api/posts/${createdPost.id}`);
  await request(`/api/posts/${createdPost.id}/comments`, {
    method: "POST",
    headers,
    body: JSON.stringify({ content: "这是一条冒烟测试评论。" })
  });
  await request(`/api/posts/${createdPost.id}/comments`);
  await request(`/api/posts/${createdPost.id}/like`, { method: "POST", headers });
  await request(`/api/posts/${createdPost.id}/like`, { method: "DELETE", headers });
  await request(`/api/posts/${createdPost.id}/collect`, { method: "POST", headers });
  await request(`/api/posts/${createdPost.id}/collect`, { method: "DELETE", headers });

  await request("/api/drafts", {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: "冒烟测试草稿",
      content: "这是一条草稿。",
      location: "杭州",
      destination: "杭州",
      category: "城市漫步",
      coverImage: ""
    })
  });
  await request("/api/drafts", { headers });
  await request("/api/notifications", { headers });
  await request("/api/notifications/read-all", { method: "POST", headers });
  await request("/api/ai/polish", {
    method: "POST",
    headers,
    body: JSON.stringify({ content: "今天去了海边，风很好。" })
  });

  console.log("API smoke check passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
