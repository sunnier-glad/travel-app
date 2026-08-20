import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const posts = [
  {
    title: "在大理醒来，先去洱海边走一场",
    excerpt: "清晨的洱海没有太多人，风从苍山方向吹来，适合慢慢把一天展开。",
    content:
      "清晨的洱海没有太多人，风从苍山方向吹来，适合慢慢把一天展开。沿着水边走一段，再回古城吃一碗热米线，整天都会变得松弛。",
    location: "云南大理",
    destination: "大理",
    category: "城市漫步",
    coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80"
  },
  {
    title: "成都三日，只把节奏调慢一点",
    excerpt: "从宽窄巷子到望平街，真正好玩的地方常常藏在一杯茶之后。",
    content:
      "成都适合把计划表写得稀疏一点。上午去公园喝茶，下午逛小街和书店，晚上再找一家热闹的小馆。比起赶景点，更值得记住的是城市的呼吸。",
    location: "四川成都",
    destination: "成都",
    category: "美食地图",
    coverImage: "https://images.unsplash.com/photo-1519659528534-7fd733a832a0?auto=format&fit=crop&w=1200&q=80"
  },
  {
    title: "青岛海边骑行路线：从栈桥到八大关",
    excerpt: "海风、红瓦和坡路，是青岛最轻快的一条城市线索。",
    content:
      "从栈桥出发，沿海边慢慢骑到八大关，路上可以随时停下来拍海。午后光线柔和，树影落在老建筑上，很适合第一次来青岛的人。",
    location: "山东青岛",
    destination: "青岛",
    category: "周末短途",
    coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80"
  },
  {
    title: "杭州雨天，不急着去西湖",
    excerpt: "雨天的杭州适合钻进小巷，找一间安静的茶馆。",
    content:
      "雨天的西湖当然好看，但人少的小巷也值得留时间。找一间临窗茶馆，看雨落在青石板上，再去湖边走一小段，行程就刚刚好。",
    location: "浙江杭州",
    destination: "杭州",
    category: "城市漫步",
    coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80"
  },
  {
    title: "厦门老城区的半日散步",
    excerpt: "避开最拥挤的时间，去看骑楼、旧巷和海边落日。",
    content:
      "厦门的老城区适合半日散步。先从市场边的小店吃点东西，再穿过骑楼街区，傍晚去海边等一场落日。路线不复杂，但很有生活感。",
    location: "福建厦门",
    destination: "厦门",
    category: "周末短途",
    coverImage: "https://images.unsplash.com/photo-1493558103817-58b2924bce98?auto=format&fit=crop&w=1200&q=80"
  },
  {
    title: "重庆夜景之外，还有山城小路",
    excerpt: "如果只看夜景，会错过重庆白天层层叠叠的街巷。",
    content:
      "重庆的魅力不只在夜景。白天沿着山城步道走，能看到生活在坡道和台阶之间自然展开。热闹、立体、烟火气都在路上。",
    location: "重庆",
    destination: "重庆",
    category: "摄影路线",
    coverImage: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=80"
  },
  {
    title: "西安城墙下的一天",
    excerpt: "从早市到城墙骑行，古城的节奏比想象中更日常。",
    content:
      "早上先去早市吃一份热乎的早餐，再去城墙上骑行。俯看街区时会发现，西安不是只有古迹，更多是古迹旁边认真生活的人。",
    location: "陕西西安",
    destination: "西安",
    category: "历史人文",
    coverImage: "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80"
  },
  {
    title: "苏州园林之间，留白才是重点",
    excerpt: "看园林不用贪多，两座园子加一条老街就足够从容。",
    content:
      "苏州园林适合慢慢看。不要一天塞满太多目的地，挑两座园子细看窗、石和水，再去平江路走一段，留白会让记忆更清楚。",
    location: "江苏苏州",
    destination: "苏州",
    category: "历史人文",
    coverImage: "https://images.unsplash.com/photo-1528164344705-47542687000d?auto=format&fit=crop&w=1200&q=80"
  }
];

async function main() {
  await prisma.notification.deleteMany();
  await prisma.draft.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.like.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);
  const user = await prisma.user.create({
    data: {
      email: "demo@xintu.local",
      passwordHash,
      nickname: "林清禾",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
      bio: "喜欢在城市边缘散步，也记录慢下来的旅程。"
    }
  });

  const createdPosts = await Promise.all(
    posts.map((post, index) =>
      prisma.post.create({
        data: {
          ...post,
          authorId: user.id,
          viewCount: 120 + index * 37
        }
      })
    )
  );

  await prisma.comment.createMany({
    data: [
      { postId: createdPosts[0].id, userId: user.id, content: "这条路线很适合周末慢慢走。" },
      { postId: createdPosts[1].id, userId: user.id, content: "茶馆和小街的组合太舒服了。" }
    ]
  });

  await prisma.like.create({ data: { postId: createdPosts[0].id, userId: user.id } });
  await prisma.collection.create({ data: { postId: createdPosts[1].id, userId: user.id } });
  await prisma.draft.create({
    data: {
      userId: user.id,
      title: "还没写完的南京旅行",
      content: "想从梧桐树和秦淮河写起。",
      location: "江苏南京",
      destination: "南京",
      category: "历史人文",
      coverImage: ""
    }
  });
  await prisma.notification.createMany({
    data: [
      { userId: user.id, type: "comment", title: "新的评论", content: "有人评论了你的旅行笔记。" },
      { userId: user.id, type: "like", title: "新的点赞", content: "有人喜欢了你的旅行笔记。" }
    ]
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
