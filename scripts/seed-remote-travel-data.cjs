const { Client } = require(process.env.SSH2_MODULE || `${process.env.TEMP}\\codex-ssh2\\node_modules\\ssh2`);

const seedScript = String.raw`
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const authors = [
  { email: 'demo-travel-001@xintu.local', nickname: '岛屿来信', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80', bio: '喜欢海边和慢节奏路线。' },
  { email: 'demo-travel-002@xintu.local', nickname: '山城小路', avatar: 'https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=300&q=80', bio: '城市漫步和街头小吃爱好者。' },
  { email: 'demo-travel-003@xintu.local', nickname: '风里有茶', avatar: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=300&q=80', bio: '茶山、古城和小巷记录。' },
  { email: 'demo-travel-004@xintu.local', nickname: '周末地图', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80', bio: '两三天短途路线收集者。' },
  { email: 'demo-travel-005@xintu.local', nickname: '阿远在路上', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80', bio: '自驾、公路和远方。' },
  { email: 'demo-travel-006@xintu.local', nickname: '南方早市', avatar: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=300&q=80', bio: '把城市从早餐开始写起。' },
  { email: 'demo-travel-007@xintu.local', nickname: '小满和妈妈', avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=300&q=80', bio: '亲子轻松游，不赶路。' },
  { email: 'demo-travel-008@xintu.local', nickname: '日落收藏家', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=300&q=80', bio: '专门找适合看日落的地方。' },
  { email: 'demo-travel-009@xintu.local', nickname: '小巷慢慢走', avatar: 'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?auto=format&fit=crop&w=300&q=80', bio: '在旧街区里走很久。' },
  { email: 'demo-travel-010@xintu.local', nickname: '青山计划', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80', bio: '山野、村落和轻徒步。' }
];

const places = [
  { name: '大理', location: '云南大理', cover: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80', categories: ['城市漫步', '情侣', '小众路线'], highlights: ['洱海骑行', '古城早市', '苍山脚下咖啡'] },
  { name: '杭州', location: '浙江杭州', cover: 'https://images.unsplash.com/photo-1552508744-1696d4464960?auto=format&fit=crop&w=1200&q=80', categories: ['自然风景', '城市漫步', '美食'], highlights: ['龙坞茶山', '运河夜行', '小河直街'] },
  { name: '成都', location: '四川成都', cover: 'https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80', categories: ['美食', '城市漫步', '亲子'], highlights: ['玉林老街', '盖碗茶', '社区小店'] },
  { name: '青海', location: '青海湖环线', cover: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80', categories: ['公路旅行', '自然风景', '小众路线'], highlights: ['湖边公路', '草原落日', '高原星空'] },
  { name: '巴厘岛', location: '印度尼西亚巴厘岛', cover: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80', categories: ['海岛', '情侣', '亲子'], highlights: ['金巴兰日落', '乌布稻田', '海边晚餐'] },
  { name: '上海', location: '上海徐汇', cover: 'https://images.unsplash.com/photo-1538428494232-9c0d8a3ab403?auto=format&fit=crop&w=1200&q=80', categories: ['城市漫步', '美食', '情侣'], highlights: ['衡复梧桐', '外滩夜景', '展览咖啡'] },
  { name: '厦门', location: '福建厦门', cover: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80', categories: ['海岛', '美食', '亲子'], highlights: ['环岛骑行', '八市小吃', '海边民宿'] },
  { name: '重庆', location: '重庆渝中', cover: 'https://images.unsplash.com/photo-1543158266-0066955047b1?auto=format&fit=crop&w=1200&q=80', categories: ['美食', '城市漫步', '公路旅行'], highlights: ['山城步道', '夜景轻轨', '火锅小面'] },
  { name: '南京', location: '江苏南京', cover: 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=80', categories: ['城市漫步', '美食', '小众路线'], highlights: ['老城南', '秦淮夜色', '梧桐大道'] },
  { name: '苏州', location: '江苏苏州', cover: 'https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80', categories: ['城市漫步', '小众路线', '情侣'], highlights: ['双塔市集', '园林午后', '河边小巷'] },
  { name: '西安', location: '陕西西安', cover: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80', categories: ['美食', '城市漫步', '亲子'], highlights: ['城墙骑行', '早市碳水', '博物馆半日'] },
  { name: '桂林', location: '广西桂林', cover: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80', categories: ['自然风景', '亲子', '公路旅行'], highlights: ['漓江船程', '阳朔骑行', '田园傍晚'] },
  { name: '三亚', location: '海南三亚', cover: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=1200&q=80', categories: ['海岛', '亲子', '情侣'], highlights: ['海棠湾', '椰林海风', '海南菜'] },
  { name: '张家界', location: '湖南张家界', cover: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80', categories: ['自然风景', '小众路线', '亲子'], highlights: ['森林公园', '金鞭溪', '峰林云雾'] },
  { name: '丽江', location: '云南丽江', cover: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80', categories: ['情侣', '城市漫步', '小众路线'], highlights: ['白沙古镇', '雪山远景', '古城清晨'] },
  { name: '阿那亚', location: '河北秦皇岛', cover: 'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80', categories: ['情侣', '海岛', '小众路线'], highlights: ['海边礼堂', '图书馆', '周末发呆'] },
  { name: '婺源', location: '江西婺源', cover: 'https://images.unsplash.com/photo-1495567720989-cebdbdd97913?auto=format&fit=crop&w=1200&q=80', categories: ['小众路线', '自然风景', '公路旅行'], highlights: ['徽派村落', '山间小路', '晒秋'] },
  { name: '北京', location: '北京东城', cover: 'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?auto=format&fit=crop&w=1200&q=80', categories: ['城市漫步', '小众路线', '美食'], highlights: ['胡同散步', '什刹海黄昏', '展览咖啡'] },
  { name: '广州', location: '广东广州', cover: 'https://images.unsplash.com/photo-1526406915894-7bcd65f60845?auto=format&fit=crop&w=1200&q=80', categories: ['美食', '城市漫步', '亲子'], highlights: ['早茶', '骑楼街', '珠江夜风'] },
  { name: '深圳', location: '广东深圳', cover: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=80', categories: ['海岛', '城市漫步', '情侣'], highlights: ['海边栈道', '山海视野', '城市夜景'] },
  { name: '长沙', location: '湖南长沙', cover: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80', categories: ['美食', '城市漫步', '情侣'], highlights: ['夜市小吃', '湘江散步', '岳麓山'] },
  { name: '武汉', location: '湖北武汉', cover: 'https://images.unsplash.com/photo-1565967511849-76a60a516170?auto=format&fit=crop&w=1200&q=80', categories: ['城市漫步', '美食', '亲子'], highlights: ['江边轮渡', '热干面', '江滩傍晚'] },
  { name: '洛阳', location: '河南洛阳', cover: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=80', categories: ['小众路线', '城市漫步', '美食'], highlights: ['龙门石窟', '老城夜游', '汤馆早餐'] },
  { name: '哈尔滨', location: '黑龙江哈尔滨', cover: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80', categories: ['自然风景', '城市漫步', '亲子'], highlights: ['中央大街', '松花江', '冰雪夜景'] },
  { name: '呼伦贝尔', location: '内蒙古呼伦贝尔', cover: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80', categories: ['公路旅行', '亲子', '自然风景'], highlights: ['草原公路', '边境小城', '牧场日落'] },
  { name: '伊犁', location: '新疆伊犁', cover: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80', categories: ['公路旅行', '自然风景', '小众路线'], highlights: ['雪山草甸', '花海公路', '牧场木屋'] },
  { name: '香格里拉', location: '云南香格里拉', cover: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80', categories: ['自然风景', '小众路线', '情侣'], highlights: ['高原湖泊', '古城休息', '寺院晨光'] },
  { name: '腾冲', location: '云南腾冲', cover: 'https://images.unsplash.com/photo-1495567720989-cebdbdd97913?auto=format&fit=crop&w=1200&q=80', categories: ['小众路线', '情侣', '自然风景'], highlights: ['火山温泉', '银杏村', '慢住两晚'] },
  { name: '泉州', location: '福建泉州', cover: 'https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80', categories: ['美食', '城市漫步', '小众路线'], highlights: ['古城小吃', '开元寺', '海丝遗迹'] },
  { name: '福州', location: '福建福州', cover: 'https://images.unsplash.com/photo-1552508744-1696d4464960?auto=format&fit=crop&w=1200&q=80', categories: ['城市漫步', '美食', '自然风景'], highlights: ['三坊七巷', '鼓岭山路', '锅边鱼丸'] },
  { name: '北海', location: '广西北海', cover: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80', categories: ['海岛', '亲子', '情侣'], highlights: ['银滩玩沙', '涠洲岛', '海边日落'] },
  { name: '澳门', location: '澳门半岛', cover: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80', categories: ['美食', '情侣', '城市漫步'], highlights: ['葡式建筑', '步行美食线', '老街夜色'] }
];

function buildTitle(place, variant) {
  if (variant === 0) return place.name + '两天一晚，把节奏放慢的路线';
  if (variant === 1) return place.name + '第一次去，建议先收藏这条轻松玩法';
  return place.name + '不赶景点的一天，留给' + place.highlights[0];
}

function buildContent(place, variant) {
  if (variant === 0) {
    return '这次去' + place.name + '没有把行程排得太满，上午安排' + place.highlights[0] + '，下午留给' + place.highlights[1] + '，晚上再慢慢找一家本地小店吃饭。' + place.name + '更适合用走路和停留来感受，别把所有时间都交给排队和打卡。预算有限的话，住宿可以选交通方便的区域，把钱花在体验和餐食上。';
  }
  if (variant === 1) {
    return '如果你第一次去' + place.name + '，可以先从' + place.highlights[0] + '开始。这个点比较容易进入状态，也方便接上' + place.highlights[2] + '。建议每天只安排两到三个重点，中间留出休息和临时改变路线的时间。旅行体验往往不是因为点多，而是因为每一段都能舒服完成。';
  }
  return place.name + '最打动我的地方，是它不只有攻略里那几个标准答案。我们把大半天留给' + place.highlights[1] + '，路上遇到的小店和街角反而更有记忆点。适合朋友、情侣或亲子把强度降下来，慢慢走，慢慢吃，慢慢拍照。';
}

function excerptOf(content) {
  return content.length > 90 ? content.slice(0, 90) + '...' : content;
}

async function main() {
  const previous = await prisma.user.findMany({ where: { email: { startsWith: 'demo-travel-' } }, select: { id: true } });
  const previousIds = previous.map((user) => user.id);
  if (previousIds.length) {
    await prisma.user.deleteMany({ where: { id: { in: previousIds } } });
  }

  const createdAuthors = [];
  for (const author of authors) {
    createdAuthors.push(await prisma.user.create({ data: { email: author.email, passwordHash: 'demo-not-for-login', nickname: author.nickname, avatar: author.avatar, bio: author.bio, hobbies: '旅行记录、城市漫步、路线整理' } }));
  }

  const now = Date.now();
  const posts = [];
  let index = 0;
  for (const place of places) {
    for (let variant = 0; variant < 3; variant += 1) {
      const author = createdAuthors[index % createdAuthors.length];
      const content = buildContent(place, variant);
      const createdAt = new Date(now - index * 3 * 60 * 60 * 1000);
      posts.push({ authorId: author.id, title: buildTitle(place, variant), excerpt: excerptOf(content), content, location: place.location, destination: place.name, category: place.categories[variant % place.categories.length], coverImage: place.cover, viewCount: 900 + index * 137, createdAt, updatedAt: createdAt });
      index += 1;
    }
  }

  await prisma.post.createMany({ data: posts });
  const demoPostCount = await prisma.post.count({ where: { author: { email: { startsWith: 'demo-travel-' } } } });
  const totalPostCount = await prisma.post.count();
  const sample = await prisma.post.findFirst({ where: { author: { email: { startsWith: 'demo-travel-' } } }, orderBy: { createdAt: 'desc' }, select: { title: true, destination: true, author: { select: { nickname: true } } } });
  console.log(JSON.stringify({ createdAuthors: createdAuthors.length, demoPostCount, totalPostCount, sample }));
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await prisma.$disconnect(); });
`;

function connect() {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn.on("ready", () => resolve(conn));
    conn.on("error", reject);
    conn.connect({
      host: process.env.XINTU_SSH_HOST,
      port: Number(process.env.XINTU_SSH_PORT || 22),
      username: process.env.XINTU_SSH_USER || "root",
      password: process.env.XINTU_SSH_PASSWORD,
    });
  });
}

function openSftp(conn) {
  return new Promise((resolve, reject) => conn.sftp((err, sftp) => (err ? reject(err) : resolve(sftp))));
}

function writeRemoteFile(sftp, remotePath, contents) {
  return new Promise((resolve, reject) => sftp.writeFile(remotePath, contents, "utf8", (err) => (err ? reject(err) : resolve())));
}

function unlinkRemoteFile(sftp, remotePath) {
  return new Promise((resolve) => sftp.unlink(remotePath, () => resolve()));
}

function exec(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err);
      let out = "";
      let errOut = "";
      stream.on("close", (code) => (code === 0 ? resolve({ out, errOut }) : reject(new Error(`Command failed ${code}\n${out}\n${errOut}`))));
      stream.on("data", (data) => {
        out += data.toString();
      });
      stream.stderr.on("data", (data) => {
        errOut += data.toString();
      });
    });
  });
}

(async () => {
  if (!process.env.XINTU_SSH_HOST) {
    throw new Error("XINTU_SSH_HOST is required.");
  }
  if (!process.env.XINTU_SSH_PASSWORD) {
    throw new Error("XINTU_SSH_PASSWORD is required.");
  }

  const conn = await connect();
  const sftp = await openSftp(conn);
  const remotePath = "/www/xintu/server/tmp-seed-travel-data.mjs";
  await writeRemoteFile(sftp, remotePath, seedScript);
  const result = await exec(conn, `cd /www/xintu/server && node ${remotePath}`);
  await unlinkRemoteFile(sftp, remotePath);
  conn.end();
  process.stdout.write(result.out.trim());
  if (result.errOut.trim()) process.stderr.write(result.errOut.trim());
})().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
