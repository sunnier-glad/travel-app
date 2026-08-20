import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { optionalAuth, requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import { prisma } from "../prisma.js";
import { createCommentSchema, createPostSchema, updatePostSchema } from "../schemas/posts.js";
import { mapPost, postInclude } from "../services/postMapper.js";
import { asyncRoute, createExcerpt } from "./helpers.js";

const router = Router();
const coverDir = path.resolve(process.cwd(), "public", "uploads", "covers");
const pendingTripMateStatus = "pending";
const acceptedTripMateStatus = "accepted";

fs.mkdirSync(coverDir, { recursive: true });

const coverUpload = multer({
  storage: multer.diskStorage({
    destination: coverDir,
    filename: (req, file, callback) => {
      const userId = (req as AuthedRequest).userId ?? "user";
      const extensionByType: Record<string, string> = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
      };
      callback(null, `${userId}-${Date.now()}${extensionByType[file.mimetype] ?? path.extname(file.originalname)}`);
    }
  }),
  fileFilter: (_req, file, callback) => {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedTypes.has(file.mimetype)) {
      callback(new HttpError(400, "封面仅支持 JPG、PNG 或 WebP 图片。"));
      return;
    }
    callback(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

async function findPostForResponse(id: string) {
  return prisma.post.findUnique({ where: { id }, include: postInclude });
}

async function createNotification(userId: string, type: string, title: string, content: string) {
  await prisma.notification.create({ data: { userId, type, title, content } });
}

function normalizeImageUrls(coverImage: string, imageUrls?: string[]) {
  const urls = (imageUrls?.length ? imageUrls : [coverImage]).map((url) => url.trim()).filter(Boolean);
  return [...new Set(urls)].slice(0, 9);
}

function parseTripPeopleLimit(limit: string) {
  const parsed = Number.parseInt(limit.match(/\d+/)?.[0] ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

const tripMateApplySchema = z.object({
  message: z.string().max(500).default("")
});

router.get(
  "/",
  optionalAuth,
  asyncRoute(async (req, res) => {
    const { category, destination, search } = req.query;
    const searchValue = typeof search === "string" ? search.trim() : "";
    const posts = await prisma.post.findMany({
      where: {
        ...(typeof category === "string" && category ? { category } : {}),
        ...(typeof destination === "string" && destination ? { destination } : {}),
        ...(searchValue
          ? {
              OR: [
                { title: { contains: searchValue } },
                { excerpt: { contains: searchValue } },
                { content: { contains: searchValue } },
                { location: { contains: searchValue } },
                { destination: { contains: searchValue } },
                { author: { nickname: { contains: searchValue } } }
              ]
            }
          : {})
      },
      orderBy: { createdAt: "desc" },
      include: postInclude
    });
    res.json(posts.map((post) => mapPost(post, (req as AuthedRequest).userId)));
  })
);

router.post(
  "/cover",
  requireAuth,
  coverUpload.single("cover"),
  asyncRoute(async (req, res) => {
    if (!req.file) throw new HttpError(400, "请选择要上传的封面图片。");
    const origin = `${req.protocol}://${req.get("host")}`;
    res.json({ coverImage: `${origin}/uploads/covers/${req.file.filename}` });
  })
);

router.post(
  "/images",
  requireAuth,
  coverUpload.array("images", 9),
  asyncRoute(async (req, res) => {
    const files = Array.isArray(req.files) ? req.files : [];
    if (!files.length) throw new HttpError(400, "请选择要上传的游记图片。");
    const origin = `${req.protocol}://${req.get("host")}`;
    const images = files.map((file) => `${origin}/uploads/covers/${file.filename}`);
    res.json({ images, coverImage: images[0] });
  })
);

router.post(
  "/:id/trip-mate-requests",
  requireAuth,
  asyncRoute(async (req, res) => {
    const requesterId = (req as AuthedRequest).userId!;
    const input = tripMateApplySchema.parse(req.body ?? {});
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
      include: { author: true, tripMateRequests: { where: { status: acceptedTripMateStatus }, select: { id: true } } }
    });
    if (!post) throw new HttpError(404, "旅行笔记不存在。");
    if (!post.isRecruiting) throw new HttpError(400, "这篇游记暂未招募旅伴。");
    if (post.authorId === requesterId) throw new HttpError(400, "不能申请自己的同行招募。");
    const peopleLimit = parseTripPeopleLimit(post.tripPeopleLimit);
    if (peopleLimit && post.tripMateRequests.length >= peopleLimit) {
      throw new HttpError(400, "这篇游记已招募完成。");
    }

    const request = await prisma.tripMateRequest.upsert({
      where: { postId_requesterId: { postId: post.id, requesterId } },
      create: {
        postId: post.id,
        authorId: post.authorId,
        requesterId,
        message: input.message.trim(),
        status: pendingTripMateStatus
      },
      update: {
        message: input.message.trim(),
        status: pendingTripMateStatus
      }
    });

    await createNotification(post.authorId, "recommendation", "新的同行申请", `有人申请加入你的「${post.title}」。`);
    res.status(201).json({ id: request.id, status: request.status });
  })
);

router.get(
  "/:id",
  optionalAuth,
  asyncRoute(async (req, res) => {
    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, "旅行笔记不存在。");

    const post = await prisma.post.update({ where: { id: req.params.id }, data: { viewCount: { increment: 1 } }, include: postInclude });
    res.json(mapPost(post, (req as AuthedRequest).userId));
  })
);

router.post(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId;
    const input = createPostSchema.parse(req.body);
    const imageUrls = normalizeImageUrls(input.coverImage, input.imageUrls);
    const post = await prisma.post.create({
      data: {
        title: input.title,
        content: input.content,
        location: input.location,
        destination: input.destination,
        category: input.category,
        coverImage: imageUrls[0] ?? input.coverImage,
        isRecruiting: input.isRecruiting,
        tripStartDate: input.isRecruiting ? input.tripStartDate.trim() : "",
        tripPeopleLimit: input.isRecruiting ? input.tripPeopleLimit.trim() : "",
        tripBudget: input.isRecruiting ? input.tripBudget.trim() : "",
        tripPreference: input.isRecruiting ? input.tripPreference.trim() : "",
        excerpt: createExcerpt(input.content),
        author: { connect: { id: userId! } },
        images: {
          create: imageUrls.map((url, index) => ({ url, sortOrder: index }))
        }
      },
      include: postInclude
    });
    res.status(201).json(mapPost(post, userId));
  })
);

router.patch(
  "/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId;
    const input = updatePostSchema.parse(req.body);
    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, "旅行笔记不存在。");
    if (existing.authorId !== userId) throw new HttpError(403, "只能修改自己的旅行笔记。");
    const { imageUrls, ...postInput } = input;
    const nextImageUrls = imageUrls ? normalizeImageUrls(postInput.coverImage ?? existing.coverImage, imageUrls) : null;

    const post = await prisma.post.update({
      where: { id: req.params.id },
      data: {
        ...postInput,
        ...(nextImageUrls ? { coverImage: nextImageUrls[0] ?? existing.coverImage } : {}),
        ...(postInput.isRecruiting === false
          ? { tripStartDate: "", tripPeopleLimit: "", tripBudget: "", tripPreference: "" }
          : {}),
        ...(input.content ? { excerpt: createExcerpt(input.content) } : {}),
        ...(nextImageUrls
          ? {
              images: {
                deleteMany: {},
                create: nextImageUrls.map((url, index) => ({ url, sortOrder: index }))
              }
            }
          : {})
      },
      include: postInclude
    });
    res.json(mapPost(post, userId));
  })
);

router.delete(
  "/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId;
    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, "旅行笔记不存在。");
    if (existing.authorId !== userId) throw new HttpError(403, "只能删除自己的旅行笔记。");
    await prisma.post.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

router.get(
  "/:id/comments",
  asyncRoute(async (req, res) => {
    const comments = await prisma.comment.findMany({
      where: { postId: req.params.id },
      orderBy: { createdAt: "asc" },
      include: { user: true }
    });
    res.json(
      comments.map((comment) => ({
        id: comment.id,
        content: comment.content,
        createdAt: comment.createdAt.toISOString(),
        user: {
          id: comment.user.id,
          name: comment.user.nickname,
          avatar: comment.user.avatar
        }
      }))
    );
  })
);

router.post(
  "/:id/comments",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const input = createCommentSchema.parse(req.body);
    const post = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!post) throw new HttpError(404, "旅行笔记不存在。");

    const comment = await prisma.comment.create({
      data: { postId: post.id, userId, content: input.content },
      include: { user: true }
    });

    if (post.authorId !== userId) {
      await createNotification(post.authorId, "comment", "新的评论", "有人评论了你的旅行笔记。");
    }

    res.status(201).json({
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt.toISOString(),
      user: {
        id: comment.user.id,
        name: comment.user.nickname,
        avatar: comment.user.avatar
      }
    });
  })
);

router.post(
  "/:id/like",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const post = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!post) throw new HttpError(404, "旅行笔记不存在。");

    await prisma.like.upsert({
      where: { postId_userId: { postId: post.id, userId } },
      create: { postId: post.id, userId },
      update: {}
    });

    if (post.authorId !== userId) {
      await createNotification(post.authorId, "like", "新的点赞", "有人喜欢了你的旅行笔记。");
    }

    const updated = await findPostForResponse(post.id);
    res.json(updated ? mapPost(updated, userId) : { ok: true });
  })
);

router.delete(
  "/:id/like",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    await prisma.like.deleteMany({ where: { postId: req.params.id, userId } });
    res.json({ ok: true });
  })
);

router.post(
  "/:id/collect",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const post = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!post) throw new HttpError(404, "旅行笔记不存在。");

    await prisma.collection.upsert({
      where: { postId_userId: { postId: post.id, userId } },
      create: { postId: post.id, userId },
      update: {}
    });

    const updated = await findPostForResponse(post.id);
    res.json(updated ? mapPost(updated, userId) : { ok: true });
  })
);

router.delete(
  "/:id/collect",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    await prisma.collection.deleteMany({ where: { postId: req.params.id, userId } });
    res.json({ ok: true });
  })
);

export default router;
