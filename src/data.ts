import type { AppState, Draft } from "./types";
import { extraDestinations, extraPosts } from "./extraTravelData";

export const categories = ["推荐", "城市漫步", "自然风景", "公路旅行", "海岛", "美食", "亲子", "情侣", "小众路线"] as const;

export const emptyDraft: Draft = {
  title: "",
  location: "",
  destinationId: "dali",
  category: "城市漫步",
  content: "",
  coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
  imageUrls: ["https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80"],
  isRecruiting: false,
  tripStartDate: "",
  tripPeopleLimit: "",
  tripBudget: "",
  tripPreference: "",
  updatedAt: ""
};

export const initialState: AppState = {
  profile: {
    name: "林清禾",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
    bio: "喜欢在城市边缘散步，也记录慢下来的旅程。",
    birthday: "",
    hobbies: "城市漫步、慢旅行、咖啡小店"
  },
  draft: emptyDraft,
  destinations: [
    {
      id: "dali",
      name: "大理",
      subtitle: "洱海、古城和山风里的日常",
      coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
      postCount: 24,
      tags: ["湖边", "古城", "周末"]
    },
    {
      id: "hangzhou",
      name: "杭州",
      subtitle: "西湖之外的茶山、小巷与慢生活",
      coverImage: "https://images.unsplash.com/photo-1552508744-1696d4464960?auto=format&fit=crop&w=1200&q=80",
      postCount: 18,
      tags: ["茶山", "城市", "散步"]
    },
    {
      id: "chengdu",
      name: "成都",
      subtitle: "老街、茶馆和松弛的街头节奏",
      coverImage: "https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80",
      postCount: 21,
      tags: ["美食", "街巷", "人文"]
    },
    {
      id: "qinghai",
      name: "青海",
      subtitle: "湖泊、荒原和一路向西的公路",
      coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80",
      postCount: 16,
      tags: ["自驾", "湖泊", "高原"]
    },
    {
      id: "bali",
      name: "巴厘岛",
      subtitle: "海浪、稻田和适合发呆的午后",
      coverImage: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
      postCount: 13,
      tags: ["海岛", "度假", "日落"]
    },
    {
      id: "shanghai",
      name: "上海",
      subtitle: "梧桐、弄堂和黄浦江边的城市切片",
      coverImage: "https://images.unsplash.com/photo-1538428494232-9c0d8a3ab403?auto=format&fit=crop&w=1200&q=80",
      postCount: 32,
      tags: ["城市", "夜景", "展览"]
    },
    {
      id: "xiamen",
      name: "厦门",
      subtitle: "海风、老别墅和适合骑行的岛路",
      coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
      postCount: 27,
      tags: ["海边", "骑行", "小吃"]
    },
    {
      id: "chongqing",
      name: "重庆",
      subtitle: "山城步道、江景和热辣夜宵",
      coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80",
      postCount: 29,
      tags: ["山城", "夜景", "美食"]
    },
    {
      id: "nanjing",
      name: "南京",
      subtitle: "梧桐大道、老城南和秦淮河夜色",
      coverImage: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=80",
      postCount: 22,
      tags: ["人文", "古都", "散步"]
    },
    {
      id: "suzhou",
      name: "苏州",
      subtitle: "园林之外的小巷、水岸和评弹声",
      coverImage: "https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80",
      postCount: 20,
      tags: ["园林", "江南", "慢游"]
    },
    {
      id: "xian",
      name: "西安",
      subtitle: "城墙、早市和夜里热闹的碳水地图",
      coverImage: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80",
      postCount: 26,
      tags: ["历史", "美食", "夜市"]
    },
    {
      id: "guilin",
      name: "桂林",
      subtitle: "漓江山水、阳朔骑行和田园傍晚",
      coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
      postCount: 19,
      tags: ["山水", "骑行", "亲子"]
    },
    {
      id: "sanya",
      name: "三亚",
      subtitle: "椰林、海湾和不用赶路的热带假期",
      coverImage: "https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=1200&q=80",
      postCount: 25,
      tags: ["海岛", "亲子", "度假"]
    },
    {
      id: "zhangjiajie",
      name: "张家界",
      subtitle: "峰林云雾、玻璃桥和森林里的深呼吸",
      coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80",
      postCount: 17,
      tags: ["自然", "徒步", "摄影"]
    },
    {
      id: "lijiang",
      name: "丽江",
      subtitle: "雪山脚下的古城、村落和清晨阳光",
      coverImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
      postCount: 23,
      tags: ["雪山", "古城", "情侣"]
    },
    {
      id: "aranya",
      name: "阿那亚",
      subtitle: "海边图书馆、礼堂和松弛的周末",
      coverImage: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
      postCount: 14,
      tags: ["海边", "建筑", "周末"]
    },
    {
      id: "wuyuan",
      name: "婺源",
      subtitle: "徽派村落、油菜花和山间小路",
      coverImage: "https://images.unsplash.com/photo-1495567720989-cebdbdd97913?auto=format&fit=crop&w=1200&q=80",
      postCount: 16,
      tags: ["村落", "春天", "小众"]
    },
    ...extraDestinations
  ],
  posts: [
    {
      id: "post-dali-morning",
      title: "在大理醒来，先去洱海边走一圈",
      excerpt: "清晨的洱海没有太多人，风从苍山方向吹来，适合慢慢把一天展开。",
      content:
        "到大理的第二天，我没有急着去打卡热门路线，而是沿着才村码头往北走。清晨的洱海边很安静，骑行的人不多，湖面像一块被风轻轻揉皱的蓝布。路边的咖啡店刚开门，老板把木椅搬到门口，阳光落在白墙上，时间像是被按下了慢速键。这样的旅行不需要排得太满，给自己留一段没有目的的路，反而更容易记住一座城。",
      location: "云南大理",
      destinationId: "dali",
      category: "城市漫步",
      coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-linqinghe",
        name: "林清禾",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
        bio: "慢旅行记录者"
      },
      createdAt: "今天 09:20",
      readCount: 2380,
      likeCount: 312,
      commentCount: 2,
      liked: false,
      collected: true
    },
    {
      id: "post-hangzhou-tea",
      title: "杭州龙坞茶山，适合把手机收起来的下午",
      excerpt: "绕开西湖人流，去茶山里喝一杯新茶，听风从茶树之间穿过去。",
      content:
        "龙坞的下午很适合放慢脚步。茶山的路不宽，坡度也温柔，走到高处能看到村落屋顶和层层茶田。我们在一家临坡的小茶室坐了两个小时，老板没有催促，只是不断给壶里添水。旅行里最珍贵的常常不是景点本身，而是你终于允许自己安静下来。",
      location: "浙江杭州",
      destinationId: "hangzhou",
      category: "自然风景",
      coverImage: "https://images.unsplash.com/photo-1552508744-1696d4464960?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-muyu",
        name: "沐雨",
        avatar: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "昨天 16:40",
      readCount: 1860,
      likeCount: 204,
      commentCount: 1,
      liked: true,
      collected: false
    },
    {
      id: "post-chengdu-lanes",
      title: "成都老街散步：从玉林走到芳草街",
      excerpt: "不赶景点的一天，留给街边小店、树荫和一杯盖碗茶。",
      content:
        "成都的好不一定藏在攻略里。玉林路边的小店开得很早，早餐摊的蒸汽、树下聊天的人、墙边晒太阳的老椅子，都让这座城市显得松弛。我们从玉林一路走到芳草街，中途停下来喝茶，看人来人往。旅行有时候就是换一个地方过普通日子。",
      location: "四川成都",
      destinationId: "chengdu",
      category: "城市漫步",
      coverImage: "https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-xiaoman",
        name: "小满",
        avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "2 天前",
      readCount: 4210,
      likeCount: 520,
      commentCount: 1,
      liked: false,
      collected: false
    },
    {
      id: "post-qinghai-road",
      title: "青海湖环线自驾，风景在后视镜里延长",
      excerpt: "从西宁出发，一路经过草原、湖泊和远处的雪山，适合给自己三到五天。",
      content:
        "青海湖环线最好的部分，是你不必一直寻找目的地。车窗外的景色不断变化，草原、经幡、湖面和云影会自己来到眼前。建议每天不要开太久，把时间留给路边短暂停靠。高原天气变化快，保暖衣物和防晒都要准备好。",
      location: "青海湖环线",
      destinationId: "qinghai",
      category: "公路旅行",
      coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-yeyuan",
        name: "野原",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "3 天前",
      readCount: 5020,
      likeCount: 688,
      commentCount: 0,
      liked: false,
      collected: true
    },
    {
      id: "post-bali-sunset",
      title: "巴厘岛金巴兰日落，晚餐前的海风刚刚好",
      excerpt: "不用把海岛行程塞满，给黄昏留一整段空白。",
      content:
        "金巴兰的黄昏来得很温柔。我们提前一小时到海边，先沿着沙滩走了一段，再选了靠外的位置等日落。海浪声音很稳定，像是把白天的疲惫一点点推远。海岛旅行不一定要每天换酒店、赶项目，留一段空白给海风，反而更像假期。",
      location: "印度尼西亚巴厘岛",
      destinationId: "bali",
      category: "海岛",
      coverImage: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-anan",
        name: "安安",
        avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "4 天前",
      readCount: 3760,
      likeCount: 451,
      commentCount: 0,
      liked: true,
      collected: true
    },
    {
      id: "post-dali-market",
      title: "大理北门菜市场，比古城更早醒来",
      excerpt: "想看一座城的真实日常，可以先从清晨的市场开始。",
      content:
        "北门菜市场很早就热闹起来。卖花的人把鲜切花摆在塑料桶里，摊主熟练地称菜、打包、找零。这里没有刻意设计的旅行感，却有大理真实的生活气息。买一束花，再去附近吃一碗米线，是很舒服的半日路线。",
      location: "云南大理古城",
      destinationId: "dali",
      category: "推荐",
      coverImage: "https://images.unsplash.com/photo-1495567720989-cebdbdd97913?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-luochen",
        name: "洛辰",
        avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "5 天前",
      readCount: 2940,
      likeCount: 337,
      commentCount: 0,
      liked: false,
      collected: false
    },
    {
      id: "post-hangzhou-night",
      title: "杭州夜里沿运河走，灯光比想象中安静",
      excerpt: "从桥西历史街区走到小河直街，适合饭后慢慢消食。",
      content:
        "如果白天的杭州总绕不开西湖，夜里可以去运河边走走。桥西一带的灯光不刺眼，河面会把街边的影子轻轻晃开。小河直街有不少小店，但节奏并不急。两个人并肩走，偶尔停下来拍一张水面，就足够了。",
      location: "浙江杭州运河",
      destinationId: "hangzhou",
      category: "城市漫步",
      coverImage: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-sui",
        name: "隋白",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "6 天前",
      readCount: 1680,
      likeCount: 190,
      commentCount: 0,
      liked: false,
      collected: false
    },
    {
      id: "post-qinghai-lake",
      title: "青海湖边停留二十分钟，看云影落在水面",
      excerpt: "高原的辽阔不需要太多解释，停下来就能感受到。",
      content:
        "青海湖边的风很大，云影移动得也快。我们只是把车停在安全的路边，走到能看见湖面的地方站了一会儿。那二十分钟没有特别的安排，却是整趟行程里最放松的一段。建议带一件防风外套，也别忘了把垃圾带走。",
      location: "青海湖",
      destinationId: "qinghai",
      category: "自然风景",
      coverImage: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-yunxi",
        name: "云溪",
        avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "1 周前",
      readCount: 2470,
      likeCount: 276,
      commentCount: 0,
      liked: false,
      collected: false
    },
    {
      id: "post-shanghai-wutong",
      title: "上海衡复风貌区，适合慢慢走的梧桐下午",
      excerpt: "从武康路拐进安静支路，咖啡店、旧公寓和树影都刚刚好。",
      content:
        "上海最舒服的城市漫步不一定在外滩。衡复一带的路很适合放慢速度，树影把下午切成一小块一小块，旧公寓门口偶尔有骑车的人经过。建议从武康大楼附近开始，不用排太满，把时间留给路边小店和突然出现的展览海报。",
      location: "上海徐汇",
      destinationId: "shanghai",
      category: "城市漫步",
      coverImage: "https://images.unsplash.com/photo-1538428494232-9c0d8a3ab403?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-qiao",
        name: "乔木",
        avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "1 周前",
      readCount: 3540,
      likeCount: 430,
      commentCount: 0,
      liked: false,
      collected: true
    },
    {
      id: "post-xiamen-cycle",
      title: "厦门环岛路骑行，把海风装进行程里",
      excerpt: "傍晚从曾厝垵附近出发，沿海骑一段，比赶景点更松弛。",
      content:
        "厦门的海边很适合用骑行打开。傍晚太阳不那么晒，从曾厝垵往黄厝方向走，海风会一直跟着你。路上不必每个点都停，看到喜欢的海面再下来走走。晚饭可以回到八市附近吃沙茶面和海蛎煎，路线轻松，也适合第一次来厦门的人。",
      location: "福建厦门",
      destinationId: "xiamen",
      category: "海岛",
      coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-haifeng",
        name: "海风邮局",
        avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "8 天前",
      readCount: 2860,
      likeCount: 305,
      commentCount: 0,
      liked: true,
      collected: false
    },
    {
      id: "post-chongqing-night",
      title: "重庆夜里别只去洪崖洞，山城步道更耐看",
      excerpt: "从十八梯慢慢往上走，江风、坡道和灯火会把夜色拉长。",
      content:
        "重庆适合穿一双好走的鞋。夜里从十八梯附近开始，沿着山城步道慢慢走，不用急着拍照，很多拐角都能看到江面和层叠的楼。晚饭可以留给小面或火锅，吃完再坐轻轨过江，看城市在窗外起伏。",
      location: "重庆渝中",
      destinationId: "chongqing",
      category: "美食",
      coverImage: "https://images.unsplash.com/photo-1543158266-0066955047b1?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-shancheng",
        name: "山城阿宁",
        avatar: "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "9 天前",
      readCount: 4120,
      likeCount: 566,
      commentCount: 0,
      liked: false,
      collected: false
    },
    {
      id: "post-nanjing-qinhuai",
      title: "南京老城南半日，鸭血粉丝汤之后去秦淮河",
      excerpt: "把上午留给小吃和街巷，傍晚再去河边看灯慢慢亮起来。",
      content:
        "南京很适合用吃来串起路线。上午先去老门东附近找一碗鸭血粉丝汤，再沿着街巷慢慢走。避开最热闹的时段，傍晚去秦淮河边更舒服，灯亮起来以后不用赶船，沿岸散步也很有味道。",
      location: "江苏南京",
      destinationId: "nanjing",
      category: "美食",
      coverImage: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-yanzhi",
        name: "盐枝",
        avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "10 天前",
      readCount: 2300,
      likeCount: 241,
      commentCount: 0,
      liked: false,
      collected: false
    },
    {
      id: "post-suzhou-water",
      title: "苏州平江路之外，去双塔市集吃一个早晨",
      excerpt: "早上先逛市集，再沿小巷走到河边，江南的日常更迷人。",
      content:
        "第一次去苏州可以看园林，但第二次更推荐把上午留给市集。双塔市集的早餐选择很多，吃完从附近小巷慢慢走到水边，会遇到更生活化的苏州。下午再选一个园林，不要一天塞太多点。",
      location: "江苏苏州",
      destinationId: "suzhou",
      category: "小众路线",
      coverImage: "https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-nanzhi",
        name: "南栀",
        avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "11 天前",
      readCount: 1980,
      likeCount: 206,
      commentCount: 0,
      liked: false,
      collected: true
    },
    {
      id: "post-xian-market",
      title: "西安早市比夜市更香，碳水从清晨开始",
      excerpt: "肉丸胡辣汤、甑糕和油茶麻花，适合给西安安排一个早起。",
      content:
        "西安不只有夜里的回民街。早市的节奏更接近本地生活，肉丸胡辣汤、甑糕、油茶麻花都适合小份尝试。吃完可以去城墙附近走一段，下午再安排博物馆或碑林，体力会轻松很多。",
      location: "陕西西安",
      destinationId: "xian",
      category: "美食",
      coverImage: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-guancheng",
        name: "关城",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "12 天前",
      readCount: 3760,
      likeCount: 422,
      commentCount: 0,
      liked: true,
      collected: false
    },
    {
      id: "post-guilin-family",
      title: "桂林亲子慢游，漓江之外也有轻松玩法",
      excerpt: "少爬山，多坐船和骑行，把孩子的午睡也算进行程里。",
      content:
        "带孩子去桂林，不建议把行程排成强度很高的打卡表。可以选择一段轻松的漓江船程，再去阳朔安排短距离骑行。午后留回酒店休息，傍晚再出来吃饭和散步，孩子舒服，大人也不容易崩溃。",
      location: "广西桂林",
      destinationId: "guilin",
      category: "亲子",
      coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-tangtang",
        name: "糖糖妈",
        avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "13 天前",
      readCount: 2680,
      likeCount: 319,
      commentCount: 0,
      liked: false,
      collected: false
    },
    {
      id: "post-sanya-bay",
      title: "三亚带娃住海棠湾，行程少一点反而更舒服",
      excerpt: "海边、泳池和一顿好吃的海南菜，就能撑起松弛的两天。",
      content:
        "三亚亲子游最怕每天换酒店和跨湾赶路。海棠湾更适合把节奏放慢，上午去海边或泳池，午后睡觉，傍晚再出门吃饭。想看海景可以安排一次日落，不必每天都跑景点。",
      location: "海南三亚",
      destinationId: "sanya",
      category: "亲子",
      coverImage: "https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-lanlan",
        name: "蓝蓝",
        avatar: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "2 周前",
      readCount: 3310,
      likeCount: 380,
      commentCount: 0,
      liked: false,
      collected: true
    },
    {
      id: "post-lijiang-couple",
      title: "丽江情侣两日，不赶雪山也能很浪漫",
      excerpt: "清晨逛古城，下午去白沙，晚上把时间留给院子里的风。",
      content:
        "丽江的浪漫不一定要靠密集景点。第一天清晨逛古城，避开最热闹的时段，下午去白沙喝咖啡看雪山方向。第二天可以选一个村落慢走，晚上回客栈院子坐一会儿，聊天比赶路更重要。",
      location: "云南丽江",
      destinationId: "lijiang",
      category: "情侣",
      coverImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-xiaolu",
        name: "小鹿",
        avatar: "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "2 周前",
      readCount: 2870,
      likeCount: 350,
      commentCount: 0,
      liked: true,
      collected: false
    },
    {
      id: "post-zhangjiajie-walk",
      title: "张家界森林公园两天，少排队的路线更重要",
      excerpt: "把热门点拆开走，给山里的雾和休息留足时间。",
      content:
        "张家界不适合把所有热门点压在一天。可以第一天走金鞭溪和袁家界，第二天再安排天子山。早一点出发，下午给自己留休息时间，山里天气变化快，雨衣和防滑鞋都很有必要。",
      location: "湖南张家界",
      destinationId: "zhangjiajie",
      category: "自然风景",
      coverImage: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-ling",
        name: "岭上",
        avatar: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "2 周前",
      readCount: 3090,
      likeCount: 333,
      commentCount: 0,
      liked: false,
      collected: false
    },
    {
      id: "post-aranya-weekend",
      title: "阿那亚周末两天，海边建筑和发呆刚刚好",
      excerpt: "别把行程排满，图书馆、礼堂和海边散步已经足够。",
      content:
        "阿那亚适合周末短逃离。第一天下午到达后先去海边走走，傍晚看礼堂，第二天把图书馆和咖啡留给上午。这里最舒服的是留白，不要为了拍照把每个点都赶一遍。",
      location: "河北秦皇岛",
      destinationId: "aranya",
      category: "情侣",
      coverImage: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-heyu",
        name: "和予",
        avatar: "https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "3 周前",
      readCount: 2280,
      likeCount: 291,
      commentCount: 0,
      liked: false,
      collected: true
    },
    {
      id: "post-wuyuan-village",
      title: "婺源不只油菜花，秋天的村落也很值得住一晚",
      excerpt: "避开最拥挤的花季，去村里看炊烟、晒秋和山路。",
      content:
        "婺源春天很有名，但秋天的村落更安静。可以选一个村子住一晚，傍晚和清晨都出去走走。路线不必复杂，村口、溪边、山坡上的小路都能看到日常生活。自驾会更方便，也要注意窄路会车。",
      location: "江西婺源",
      destinationId: "wuyuan",
      category: "小众路线",
      coverImage: "https://images.unsplash.com/photo-1495567720989-cebdbdd97913?auto=format&fit=crop&w=1200&q=80",
      author: {
        id: "author-moran",
        name: "墨染",
        avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80"
      },
      createdAt: "3 周前",
      readCount: 1940,
      likeCount: 224,
      commentCount: 0,
      liked: false,
      collected: false
    },
    ...extraPosts
  ],
  comments: [
    {
      id: "comment-1",
      postId: "post-dali-morning",
      authorName: "阿澈",
      authorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
      content: "这条路线很适合第一次去大理的人，早上真的比傍晚舒服很多。",
      createdAt: "20 分钟前"
    },
    {
      id: "comment-2",
      postId: "post-dali-morning",
      authorName: "南风",
      authorAvatar: "https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&w=300&q=80",
      content: "请问才村附近停车方便吗？准备周末过去。",
      createdAt: "1 小时前"
    },
    {
      id: "comment-3",
      postId: "post-hangzhou-tea",
      authorName: "迟夏",
      authorAvatar: "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?auto=format&fit=crop&w=300&q=80",
      content: "龙坞真的很适合发呆，天气好的时候茶山颜色特别干净。",
      createdAt: "昨天"
    },
    {
      id: "comment-4",
      postId: "post-chengdu-lanes",
      authorName: "川西小路",
      authorAvatar: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=300&q=80",
      content: "玉林到芳草街这一段很生活化，推荐下午四点以后走。",
      createdAt: "2 天前"
    }
  ],
  notifications: [
    {
      id: "notification-1",
      type: "like",
      title: "有人喜欢了你的游记",
      content: "阿澈赞了你发布的《在大理醒来，先去洱海边走一圈》。",
      createdAt: "10 分钟前",
      read: false
    },
    {
      id: "notification-2",
      type: "comment",
      title: "收到一条新评论",
      content: "南风询问了才村附近的停车情况。",
      createdAt: "1 小时前",
      read: false
    },
    {
      id: "notification-3",
      type: "follow",
      title: "新的关注",
      content: "云溪开始关注你的旅行记录。",
      createdAt: "昨天",
      read: true
    },
    {
      id: "notification-4",
      type: "recommendation",
      title: "为你推荐一条路线",
      content: "根据你的收藏，推荐青海湖三日自驾路线。",
      createdAt: "2 天前",
      read: true
    }
  ]
};
