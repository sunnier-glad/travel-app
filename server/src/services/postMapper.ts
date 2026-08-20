import type { Prisma } from "@prisma/client";

export const postInclude = {
  author: true,
  comments: true,
  likes: true,
  collections: true,
  images: {
    orderBy: { sortOrder: "asc" }
  },
  tripMateRequests: {
    select: { status: true }
  }
} as const satisfies Prisma.PostInclude;

type PostWithRelations = Prisma.PostGetPayload<{
  include: typeof postInclude;
}>;

export function mapPost(post: PostWithRelations, viewerId?: string) {
  const imageUrls = post.images.length ? post.images.map((image) => image.url) : [post.coverImage].filter(Boolean);
  const tripMateAcceptedCount = post.tripMateRequests.filter((request) => request.status === "accepted").length;
  const tripMatePeopleLimit = Number.parseInt(post.tripPeopleLimit.match(/\d+/)?.[0] ?? "", 10);
  const tripMateIsFull = Boolean(post.isRecruiting && Number.isFinite(tripMatePeopleLimit) && tripMatePeopleLimit > 0 && tripMateAcceptedCount >= tripMatePeopleLimit);

  return {
    id: post.id,
    title: post.title,
    excerpt: post.excerpt,
    content: post.content,
    location: post.location,
    destination: post.destination,
    destinationId: post.destination,
    category: post.category,
    coverImage: post.coverImage,
    images: imageUrls,
    isRecruiting: post.isRecruiting,
    tripStartDate: post.tripStartDate,
    tripPeopleLimit: post.tripPeopleLimit,
    tripBudget: post.tripBudget,
    tripPreference: post.tripPreference,
    tripMateAcceptedCount,
    tripMateIsFull,
    createdAt: post.createdAt.toISOString(),
    readCount: post.viewCount,
    likeCount: post.likes.length,
    commentCount: post.comments.length,
    liked: viewerId ? post.likes.some((like) => like.userId === viewerId) : false,
    collected: viewerId ? post.collections.some((collection) => collection.userId === viewerId) : false,
    author: {
      id: post.author.id,
      name: post.author.nickname,
      avatar: post.author.avatar,
      bio: post.author.bio
    }
  };
}
