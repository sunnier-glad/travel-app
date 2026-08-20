import type { Destination, TravelPost } from "./types";

export const extraDestinations: Destination[] = [
  {
    id: "beijing",
    name: "北京",
    subtitle: "胡同、展览和四季都耐看的城市路线",
    coverImage: "https://images.unsplash.com/photo-1508804185872-d7badad00f7d?auto=format&fit=crop&w=1200&q=80",
    postCount: 31,
    tags: ["胡同", "历史", "展览"]
  },
  {
    id: "guangzhou",
    name: "广州",
    subtitle: "早茶、骑楼和珠江边的松弛夜风",
    coverImage: "https://images.unsplash.com/photo-1526406915894-7bcd65f60845?auto=format&fit=crop&w=1200&q=80",
    postCount: 28,
    tags: ["早茶", "骑楼", "夜游"]
  },
  {
    id: "shenzhen",
    name: "深圳",
    subtitle: "海边栈道、山海视野和年轻城市的周末",
    coverImage: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=80",
    postCount: 24,
    tags: ["海边", "周末", "城市"]
  },
  {
    id: "changsha",
    name: "长沙",
    subtitle: "夜市、小吃和湘江边的热闹烟火",
    coverImage: "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80",
    postCount: 26,
    tags: ["夜市", "美食", "江边"]
  },
  {
    id: "wuhan",
    name: "武汉",
    subtitle: "江滩、轮渡和热干面开启的一天",
    coverImage: "https://images.unsplash.com/photo-1565967511849-76a60a516170?auto=format&fit=crop&w=1200&q=80",
    postCount: 22,
    tags: ["江城", "轮渡", "早餐"]
  },
  {
    id: "luoyang",
    name: "洛阳",
    subtitle: "古都、石窟和夜里亮起来的老城",
    coverImage: "https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=80",
    postCount: 18,
    tags: ["古都", "石窟", "夜游"]
  },
  {
    id: "harbin",
    name: "哈尔滨",
    subtitle: "冰雪、俄式建筑和冬天的松花江",
    coverImage: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80",
    postCount: 20,
    tags: ["冰雪", "建筑", "冬季"]
  },
  {
    id: "hulunbuir",
    name: "呼伦贝尔",
    subtitle: "草原、边境公路和夏天的风",
    coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80",
    postCount: 16,
    tags: ["草原", "自驾", "亲子"]
  },
  {
    id: "yili",
    name: "伊犁",
    subtitle: "雪山草甸、花海和适合慢开的公路",
    coverImage: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80",
    postCount: 21,
    tags: ["草甸", "雪山", "公路"]
  },
  {
    id: "shangrila",
    name: "香格里拉",
    subtitle: "高原湖泊、寺院和慢慢适应的海拔",
    coverImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
    postCount: 19,
    tags: ["高原", "湖泊", "人文"]
  },
  {
    id: "tengchong",
    name: "腾冲",
    subtitle: "火山、温泉和银杏村里的安静周末",
    coverImage: "https://images.unsplash.com/photo-1495567720989-cebdbdd97913?auto=format&fit=crop&w=1200&q=80",
    postCount: 15,
    tags: ["温泉", "火山", "村落"]
  },
  {
    id: "quanzhou",
    name: "泉州",
    subtitle: "古城、小吃和海丝遗迹里的生活感",
    coverImage: "https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80",
    postCount: 23,
    tags: ["古城", "美食", "小众"]
  },
  {
    id: "fuzhou",
    name: "福州",
    subtitle: "三坊七巷、鼓岭和一碗热乎的锅边",
    coverImage: "https://images.unsplash.com/photo-1552508744-1696d4464960?auto=format&fit=crop&w=1200&q=80",
    postCount: 17,
    tags: ["老城", "山路", "小吃"]
  },
  {
    id: "beihai",
    name: "北海",
    subtitle: "银滩、涠洲岛和适合亲子的慢海岛",
    coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    postCount: 20,
    tags: ["海岛", "亲子", "日落"]
  },
  {
    id: "macao",
    name: "澳门",
    subtitle: "老街、葡式建筑和可以步行完成的美食线",
    coverImage: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80",
    postCount: 25,
    tags: ["城市", "美食", "建筑"]
  }
];

export const extraPosts: TravelPost[] = [
  {
    id: "post-beijing-hutong",
    title: "北京胡同半日，避开大景点也能很有味道",
    excerpt: "从鼓楼附近慢慢走到什刹海，把咖啡、展览和老街放在一条线上。",
    content:
      "北京适合留一段不赶路的下午给胡同。可以从鼓楼附近开始，沿着支路慢慢走到什刹海，中间找一家小店坐一会儿。不要把每个名胜都压进一天，胡同里的树影、门墩和路边小馆子本身就很值得停留。",
    location: "北京东城",
    destinationId: "beijing",
    category: "城市漫步",
    coverImage: "https://images.unsplash.com/photo-1508804185872-d7badad00f7d?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-beijing-shuo",
      name: "小朔",
      avatar: "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "刚刚",
    readCount: 1460,
    likeCount: 183,
    commentCount: 0,
    liked: false,
    collected: false
  },
  {
    id: "post-guangzhou-tea",
    title: "广州早茶路线，上午不要安排得太匆忙",
    excerpt: "一盅两件之后去骑楼街散步，胃和脚步都舒服。",
    content:
      "广州的第一站可以交给早茶。建议早点到店，慢慢吃虾饺、凤爪和艇仔粥，吃完再去骑楼街区走走。这里不适合赶景点，适合把城市的味道从一壶茶里慢慢打开。",
    location: "广东广州",
    destinationId: "guangzhou",
    category: "美食",
    coverImage: "https://images.unsplash.com/photo-1526406915894-7bcd65f60845?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-yumcha",
      name: "早茶观察员",
      avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "今天 11:20",
    readCount: 2380,
    likeCount: 296,
    commentCount: 0,
    liked: false,
    collected: true
  },
  {
    id: "post-shenzhen-sea",
    title: "深圳周末去海边，半天就够换一次心情",
    excerpt: "不用请假，选一段海边栈道，傍晚再看城市灯光。",
    content:
      "深圳的周末可以很轻。上午休息，下午去海边栈道走一段，风大的时候尤其舒服。带一瓶水和一件薄外套，傍晚回到市区吃饭，行程短但很有换气感。",
    location: "广东深圳",
    destinationId: "shenzhen",
    category: "海岛",
    coverImage: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-zhiyu",
      name: "知予",
      avatar: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "今天 10:10",
    readCount: 1940,
    likeCount: 211,
    commentCount: 0,
    liked: false,
    collected: false
  },
  {
    id: "post-changsha-night",
    title: "长沙夜里不要只排队，湘江边也很好走",
    excerpt: "小吃安排两三样就够，剩下的时间留给江风和夜景。",
    content:
      "长沙很热闹，但不必把夜晚全交给排队。可以挑两三样最想吃的小吃，再去湘江边走走。夜风会把热闹降下来，第二天再安排岳麓山会轻松很多。",
    location: "湖南长沙",
    destinationId: "changsha",
    category: "美食",
    coverImage: "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-xiangjiang",
      name: "湘江夜行",
      avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "昨天 21:40",
    readCount: 3200,
    likeCount: 402,
    commentCount: 0,
    liked: true,
    collected: false
  },
  {
    id: "post-wuhan-ferry",
    title: "武汉坐一次轮渡，比赶地铁更像旅行",
    excerpt: "热干面之后去江边，花几块钱把城市从水面看一遍。",
    content:
      "武汉的早晨适合从热干面开始。吃完去江边坐轮渡，时间不长，但能从水面看到两岸的城市感。下午再安排黄鹤楼或街区散步，路线顺，体力也不会太紧。",
    location: "湖北武汉",
    destinationId: "wuhan",
    category: "城市漫步",
    coverImage: "https://images.unsplash.com/photo-1565967511849-76a60a516170?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-jiangcheng",
      name: "江城早餐",
      avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "昨天 08:10",
    readCount: 2050,
    likeCount: 236,
    commentCount: 0,
    liked: false,
    collected: false
  },
  {
    id: "post-luoyang-oldcity",
    title: "洛阳老城夜游，适合和龙门石窟分开安排",
    excerpt: "白天看石窟，晚上回老城吃饭散步，节奏更舒服。",
    content:
      "洛阳不要把石窟和老城夜游挤得太满。白天把时间留给龙门石窟，傍晚回老城吃汤和小吃，夜里看灯慢慢亮起来。古都的厚重需要一点留白。",
    location: "河南洛阳",
    destinationId: "luoyang",
    category: "小众路线",
    coverImage: "https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-gudu",
      name: "古都慢游",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "2 天前",
    readCount: 1740,
    likeCount: 198,
    commentCount: 0,
    liked: false,
    collected: true
  },
  {
    id: "post-harbin-winter",
    title: "哈尔滨冬天三件事：建筑、冰雪和热乎饭",
    excerpt: "白天看中央大街，傍晚去江边，晚上把自己交给铁锅炖。",
    content:
      "哈尔滨冬天很美，但保暖要认真。白天适合看中央大街和老建筑，傍晚去江边感受冰雪，晚上找一顿热乎饭恢复体力。手套、帽子和暖宝宝比多排两个景点重要。",
    location: "黑龙江哈尔滨",
    destinationId: "harbin",
    category: "自然风景",
    coverImage: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-xuedi",
      name: "雪地来客",
      avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "2 天前",
    readCount: 2860,
    likeCount: 357,
    commentCount: 0,
    liked: false,
    collected: false
  },
  {
    id: "post-hulunbuir-road",
    title: "呼伦贝尔亲子自驾，草原路上不用每天换酒店",
    excerpt: "少开一点，停多一点，孩子和大人都会更开心。",
    content:
      "呼伦贝尔适合把每天车程控制住。草原上的风景常常在路边，不必为了赶点一直开。带孩子的话可以选择两晚连住，留出骑马、看日落和发呆的时间。",
    location: "内蒙古呼伦贝尔",
    destinationId: "hulunbuir",
    category: "亲子",
    coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-caoyuan",
      name: "草原慢车",
      avatar: "https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "3 天前",
    readCount: 3100,
    likeCount: 410,
    commentCount: 0,
    liked: true,
    collected: false
  },
  {
    id: "post-yili-flowers",
    title: "伊犁夏天的花海，适合给公路多留一天",
    excerpt: "雪山、草甸和花海之间，最好的安排是不急着走。",
    content:
      "伊犁的夏天非常适合自驾，但不要把路程排得太紧。很多好看的地方都在两段目的地之间，看到喜欢的草甸就停下来。天气变化快，薄外套和防晒都要带。",
    location: "新疆伊犁",
    destinationId: "yili",
    category: "公路旅行",
    coverImage: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-yuanfeng",
      name: "远风",
      avatar: "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "3 天前",
    readCount: 4020,
    likeCount: 521,
    commentCount: 0,
    liked: false,
    collected: true
  },
  {
    id: "post-shangrila-lake",
    title: "香格里拉慢慢适应海拔，别第一天就冲太猛",
    excerpt: "把第一天留给古城和休息，湖泊与寺院放到后面更稳。",
    content:
      "香格里拉最重要的是别急。第一天可以住在古城附近，轻松走走，早点休息。第二天再安排湖泊或寺院，体感会好很多。高原旅行不是比谁打卡多，而是比谁更会照顾自己。",
    location: "云南香格里拉",
    destinationId: "shangrila",
    category: "自然风景",
    coverImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-gaoyuan",
      name: "高原小记",
      avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "4 天前",
    readCount: 2460,
    likeCount: 287,
    commentCount: 0,
    liked: false,
    collected: false
  },
  {
    id: "post-tengchong-hot-spring",
    title: "腾冲温泉周末，适合把行程安排得软一点",
    excerpt: "火山、银杏村和温泉，不用每天跑很多点也够舒服。",
    content:
      "腾冲适合慢慢住两晚。上午去看火山或村落，下午回酒店休息，晚上泡温泉。这里的舒服来自节奏，不是来自打卡数量。秋天的银杏村尤其适合住一晚。",
    location: "云南腾冲",
    destinationId: "tengchong",
    category: "小众路线",
    coverImage: "https://images.unsplash.com/photo-1495567720989-cebdbdd97913?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-wenquan",
      name: "温泉日历",
      avatar: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "4 天前",
    readCount: 2190,
    likeCount: 261,
    commentCount: 0,
    liked: false,
    collected: true
  },
  {
    id: "post-quanzhou-food",
    title: "泉州古城小吃线，一天吃不完也别硬撑",
    excerpt: "面线糊、肉粽、四果汤，穿插古城散步才不累。",
    content:
      "泉州适合边吃边走。不要把小吃清单当任务，挑几样最想吃的，再穿插开元寺和古城街巷。下午找地方喝一碗四果汤，晚上再慢慢决定要不要加餐。",
    location: "福建泉州",
    destinationId: "quanzhou",
    category: "美食",
    coverImage: "https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-minnan",
      name: "闽南饭点",
      avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "5 天前",
    readCount: 3650,
    likeCount: 438,
    commentCount: 0,
    liked: false,
    collected: false
  },
  {
    id: "post-fuzhou-guling",
    title: "福州鼓岭半日，夏天去山上吹风很划算",
    excerpt: "上午走老街，下午上鼓岭，晚上回城吃锅边和鱼丸。",
    content:
      "福州的路线可以一半城市一半山。上午在三坊七巷附近慢走，下午去鼓岭吹风，温度会舒服很多。晚上回城吃一碗锅边，再加鱼丸汤，轻轻松松完成一天。",
    location: "福建福州",
    destinationId: "fuzhou",
    category: "城市漫步",
    coverImage: "https://images.unsplash.com/photo-1552508744-1696d4464960?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-fuzhou",
      name: "榕城小路",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "5 天前",
    readCount: 1820,
    likeCount: 190,
    commentCount: 0,
    liked: false,
    collected: false
  },
  {
    id: "post-beihai-family",
    title: "北海亲子看海，银滩和涠洲岛别排同一天",
    excerpt: "把海边时间留足，孩子玩沙比赶路更重要。",
    content:
      "北海亲子游适合轻安排。银滩可以留半天，涠洲岛单独安排一天，不要同一天来回折腾。傍晚看日落，晚上吃海鲜，节奏简单但很完整。",
    location: "广西北海",
    destinationId: "beihai",
    category: "亲子",
    coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-haidao-family",
      name: "带娃看海",
      avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "6 天前",
    readCount: 2760,
    likeCount: 318,
    commentCount: 0,
    liked: true,
    collected: true
  },
  {
    id: "post-macao-walk",
    title: "澳门步行美食线，不坐车也能走得很完整",
    excerpt: "老街、葡式建筑和小吃可以串成一条轻松路线。",
    content:
      "澳门很适合步行。可以从老街区开始，穿过几段葡式建筑，再把蛋挞、猪扒包和咖啡穿插进去。路线不长，但拍照和吃东西都很密集，建议穿舒服的鞋。",
    location: "澳门半岛",
    destinationId: "macao",
    category: "情侣",
    coverImage: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80",
    author: {
      id: "author-macao-walk",
      name: "澳门步行线",
      avatar: "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=300&q=80"
    },
    createdAt: "6 天前",
    readCount: 3330,
    likeCount: 399,
    commentCount: 0,
    liked: false,
    collected: true
  }
];
