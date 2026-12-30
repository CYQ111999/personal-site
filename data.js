/* 唯一事实来源：所有文案、数字、链接集中于此。
 * 核对来源：GitHub主页优化/profile-README.md、resume-review/content.txt
 * 数据复核日期：2026-12-30（GitHub API 实时核验 10 个原创仓库 / 28 stars）
 */
window.SITE_DATA = {
  identity: {
    name: '陈弈全',
    nameEn: 'CHEN YIQUAN',
    githubUser: 'CYQ111999',
    githubName: 'Liwei · CYQ111999',
    githubUrl: 'https://github.com/CYQ111999',
    email: '2028590195@qq.com',
    school: '西安邮电大学',
    major: '软件工程（本科）',
    studyPeriod: '2025.09 — 2029.07',
    positioning: 'Go 后端 · 分布式系统 · Web API · AI 辅助工程 · 开源协作',
    oneLiner: '把并发的消息与连接，组织成能承受压力的系统。'
  },
  nav: {
    brand: '陈弈全',
    brandSub: '个人展馆',
    menuLabel: '馆藏'
  },
  chapters: [
    { num: '01', zh: '偶然之鲸', en: 'A Whale by Chance', id: 'ch-1' },
    { num: '02', zh: '放映室', en: 'In the Projection Room', id: 'ch-2' },
    { num: '03', zh: '馆藏编年', en: 'Chronicle in Plaster', id: 'ch-3' },
    { num: '04', zh: '关于我', en: 'After the Credits', id: 'ch-4' }
  ],
  // 馆藏编年：仅收录已核实事实，未知月份只写年份
  chronicle: [
    { date: '2025.09', title: '入学西安邮电大学', detail: '软件工程（本科），预计 2029.07 毕业', image: 'assets/plate_gate.jpg' },
    { date: '2025', title: '第一条 TCP 连接', detail: '早期 Go 学习项目 go-：命令行聊天室，并发连接与 Redis 连接池', image: 'assets/plate_terminal.jpg' },
    { date: '2025-2026 学年', title: '校级三等奖学金', detail: '西安邮电大学校级奖学金', image: 'assets/plate_medal.jpg' },
    { date: '2026.04', title: '蓝桥杯省级一等奖', detail: '全国软件和信息技术专业人才大赛（C/C++ 程序设计）', image: 'assets/certs/cert_03_bluebridge_prov_first.jpg', kind: 'cert' },
    { date: '2026.09', title: '数学建模省级二等奖', detail: '全国大学生数学建模竞赛', image: 'assets/certs/cert_04_mathmod_shaanxi_second.jpg', kind: 'cert' },
    { date: '2026', title: 'CSDN 技术博主', detail: '累计阅读量 5 万+，多次位列西安市作者周榜 TOP10', image: 'assets/plate_pen.jpg' },
    { date: '2026.10 — 2026.11', title: 'IM-Server 三层架构与容量验证', detail: 'WebSocket 3000+ 连接 · Kafka 异步消峰 · k6 单机 13,688 RPS / P99 7ms / 零错误', image: 'assets/plate_topology.jpg' },
    { date: '2026.12.30', title: '10 个原创项目 · 28 stars', detail: 'mooc-shuake-assistant 8 · gin-mall 5 · IM-Server 3 · go- 3 · 其余 5 项合计 9', image: 'assets/plate_reel.jpg' },
    { date: '2026', title: '7 个上游 PR，3 个已合并', detail: 'fillprompt #81/#82/#83 已合并；rook、seaweed-block、OpsiMate 4 个开放中', image: 'assets/plate_merge.jpg' }
  ],
  hero: {
    narrative: '由无数并发的消息与连接，汇聚成能够承受压力的系统。',
    hint: '划过鸟群',
    scroll: '点击下方胶片选场景',
    detail: '千万只飞鸟聚成一头鲸，正如无数 goroutine 与消息流汇聚成一套分布式系统。'
  },
  stats: {
    originalRepos: 10,
    totalStars: 28,
    starsDate: '2026-12-30',
    followers: 5,
    prTotal: 7,
    prMerged: 3,
    csdnReads: '5 万+',
    csdnRank: '西安市作者周榜 TOP10'
  },
  starBreakdown: [
    { repo: 'mooc-shuake-assistant', stars: 8 },
    { repo: 'gin-mall', stars: 5 },
    { repo: 'IM-Server', stars: 3 },
    { repo: 'go-', stars: 3 },
    { repo: 'bluebell', stars: 2 },
    { repo: 'exam-review-tutor', stars: 2 },
    { repo: 'exam-find-skill', stars: 2 },
    { repo: 'QuietTick', stars: 1 },
    { repo: 'shakelock', stars: 1 },
    { repo: 'csdn-auto-ops', stars: 1 }
  ],
  awards: [
    { date: '2026.04', title: '蓝桥杯全国软件和信息技术专业人才大赛（C/C++ 程序设计）', level: '省级一等奖' },
    { date: '2026.09', title: '全国大学生数学建模竞赛', level: '省级二等奖' },
    { date: '2025-2026 学年', title: '校级奖学金', level: '三等奖学金' }
  ],
  // 放映室：10 个原创 GitHub 项目（2026-12-30 GitHub API 实时核验）
  projects: [
    {
      id: 'mooc-shuake-assistant',
      name: 'mooc-shuake-assistant',
      year: '2026',
      stars: 8,
      lang: 'Python',
      tagline: '双击即用的浏览器自动化，把重复交给机器',
      description: '中国大学 MOOC《数据结构与算法》（西安邮电大学）课件 + 测验 + 作业自动化工具；Python + Playwright，双击即用，内置题库、离线依赖与提交保护。当前 stars 最高的原创仓库。',
      stack: 'Python · Playwright · 浏览器自动化',
      url: 'https://github.com/CYQ111999/mooc-shuake-assistant',
      art: 'terminal'
    },
    {
      id: 'gin-mall',
      name: 'gin-mall',
      year: '2026',
      stars: 5,
      lang: 'Go',
      tagline: '每一次下单，都要经得起并发与越权检验',
      description: '从零手写的 Go 电商后端 API：Gin + GORM + MySQL，覆盖用户、商品、购物车、地址与订单模块；实践事务与库存原子扣减、幂等支付，以及地址与购物车接口的 user_id 越权防护。',
      stack: 'Go · Gin · GORM · MySQL · JWT',
      url: 'https://github.com/CYQ111999/gin-mall',
      art: 'code'
    },
    {
      id: 'im-server',
      name: 'IM-Server',
      year: '2026',
      stars: 3,
      lang: 'Go',
      tagline: '千万条并发消息，如何各归其位',
      description: '基于 OpenIM Server v3.8 的 IM 微服务二次开发；保留 Apache-2.0 归属，按接入层—逻辑层—存储层拆分，完成模块剥离、注释中文化与中文文档重构。WebSocket 网关单实例 3000+ 并发连接，Kafka 异步消峰、落库与投递分离，推拉结合 + 会话 seq 增量补拉，Redis + 本地缓存两级缓存；k6 单机 13,688 RPS、P99 7ms、零错误。',
      stack: 'Go · gRPC · Kafka · MongoDB · Redis · WebSocket · etcd · MinIO · Prometheus · Docker · k6',
      url: 'https://github.com/CYQ111999/IM-Server',
      art: 'topology'
    },
    {
      id: 'go-',
      name: 'go-',
      year: '2026',
      stars: 3,
      lang: 'Go',
      tagline: '从一条 TCP 连接开始理解并发',
      description: '早期 Go 练习项目：基于 TCP 与 Redis 连接池的命令行聊天室，练习并发连接处理与连接复用。',
      stack: 'Go · TCP · Redis',
      url: 'https://github.com/CYQ111999/go-',
      art: 'chat'
    },
    {
      id: 'bluebell',
      name: 'bluebell',
      year: '2026',
      stars: 2,
      lang: 'Go',
      tagline: '热度、秩序与一次投票的往返',
      description: 'Go 社区/博客后端：Gin + MySQL + Redis + JWT，覆盖注册登录、发帖浏览与投票；Redis 有序集合维护热度、雪花 ID 与统一响应码。',
      stack: 'Go · Gin · MySQL · Redis · JWT · Snowflake',
      url: 'https://github.com/CYQ111999/bluebell',
      art: 'wave'
    },
    {
      id: 'exam-review-tutor',
      name: 'exam-review-tutor',
      year: '2026',
      stars: 2,
      lang: 'Python',
      tagline: '逐题批改手写作答，把复习排进间隔重复',
      description: '30 秒一键安装的长期期末复习伴学批改 Agent Skill：记住学校与薄弱点，像老师一样逐题批改手写作答并按间隔重复排复习；权限表 + 脚本强制「不代写、不编造、改计划先确认」。',
      stack: 'Python · Agent Skill · 间隔重复 · 权限护栏',
      url: 'https://github.com/CYQ111999/exam-review-tutor',
      art: 'shield'
    },
    {
      id: 'exam-find-skill',
      name: 'exam-find-skill',
      year: '2026',
      stars: 2,
      lang: 'Python',
      tagline: '按学校与科目定位公开期末卷',
      description: '30 秒一键安装的 Agent Skill：30+ 已核验公开仓库索引、开放平台 PDF 直链、跨校兜底；代码级护栏剔除付费墙，确认后下载并在对话内点开文件。',
      stack: 'Python · Agent Skill · PDF · 公开卷索引',
      url: 'https://github.com/CYQ111999/exam-find-skill',
      art: 'exam'
    },
    {
      id: 'QuietTick',
      name: 'QuietTick',
      year: '2026',
      stars: 1,
      lang: 'JavaScript',
      tagline: '静刻：不录画面，只统计专注',
      description: '纯本地静音专注统计桌面应用：摄像头只统计手机使用与离开，累计有效专注时长，结束监测领取战报。Electron + MediaPipe，运行时零联网，中英双语，MIT。',
      stack: 'Electron · MediaPipe · 离线运行 · 中英双语 · MIT',
      url: 'https://github.com/CYQ111999/QuietTick',
      art: 'focus'
    },
    {
      id: 'shakelock',
      name: 'shakelock',
      year: '2026',
      stars: 1,
      lang: 'Go',
      tagline: '鼠标贴到右边缘，窗口即刻置顶',
      description: '零依赖 Windows 小工具：鼠标靠近窗口右边缘即将其置顶，适合屏幕共享与对照查看；单文件便携、免安装，MIT。',
      stack: 'Go · Win32 · 零依赖 · 便携 · MIT',
      url: 'https://github.com/CYQ111999/shakelock',
      art: 'lock'
    },
    {
      id: 'csdn-auto-ops',
      name: 'csdn-auto-ops',
      year: '2026',
      stars: 1,
      lang: 'JavaScript',
      tagline: '配置一次，之后自动经营技术博客',
      description: '自主经营 CSDN 账号的 Agent：配置一次账号密码与创作方向，之后自动写文、发文、建专栏归类、按热度投券、抓数据并自学习优化，用户零管理。零依赖 Node 22+。',
      stack: 'Node.js · Agent · Chrome DevTools · 零依赖',
      url: 'https://github.com/CYQ111999/csdn-auto-ops',
      art: 'agent'
    }
  ],
  about: {
    csdn: 'CSDN 技术博主，累计阅读量 5 万+，多次位列西安市作者周榜 TOP10。',
    githubLine: '10 个原创项目，合计 28 stars（2026-12-30 复核），5 followers；向 4 个上游项目提交 7 个 PR，3 个已合并。',
    ticketCta: '纪念票',
    ticketNumber: 'AC-2026-0130',
    ticketDate: '2026.12.30'
  },
  ticket: {
    title: '偶然之鲸',
    titleEn: 'A WHALE BY CHANCE',
    subtitle: '由无数并发的消息与连接，汇聚成能够承受压力的系统。',
    owner: '陈弈全 · CHEN YIQUAN',
    collection: '馆藏编号',
    date: '日期',
    stamp: '已入馆',
    save: '保存票根'
  },
  commands: [
    { label: '01 · 偶然之鲸', action: 'goto', target: 'ch-1' },
    { label: '02 · 放映室 · 10 个原创项目', action: 'goto', target: 'ch-2' },
    { label: '03 · 馆藏编年', action: 'goto', target: 'ch-3' },
    { label: '04 · 关于我', action: 'goto', target: 'ch-4' },
    { label: '引导小人回到角落', action: 'guide-home' },
    { label: '复制邮箱 2028590195@qq.com', action: 'copy-email' },
    { label: '打开 GitHub · CYQ111999', action: 'open-github' },
    { label: 'rumbling · 惊散鸟群', action: 'rumbling' }
  ],
  // 引导小人台词：住在这里的小白团子，顽皮小孩口吻；全部原创，不搬运参考站原文
  guideLines: {
    gate: { text: '嘿！你是来逛的，还是来抓我的？', expr: 'calm' },
    chooseTour: { text: '跟紧点哦，我可不等慢吞吞的人。', expr: 'smile' },
    chooseSolo: { text: '哼，那我躲角落看你自己找路。', expr: 'think' },
    finish: { text: '逛完啦？那我钻回角落咯，别把我弄丢。', expr: 'wave' },
    chapters: {
      1: [
        { id: 'c1a', at: 'enter', expr: 'calm', text: '先别滚！伸手挠一下那群鸟，会痒。' },
        { id: 'c1b', at: 'scatter', expr: 'surprise', text: '哇啊啊——被你戳炸了！我才没被吓到。' },
        { id: 'c1c', at: 'after:c1b', expr: 'smile', text: '哼，排得这么整齐，一点都不好玩。' }
      ],
      2: [
        { id: 'c2a', at: 'enter', expr: 'calm', text: '十卷胶片都摆出来了，先翻哪一卷我不说。' },
        { id: 'c2b', at: 'progress', expr: 'smile', text: '这卷我偷偷留的，星标还挺多呢。' }
      ],
      3: [
        { id: 'c3a', at: 'enter', expr: 'calm', text: '这面墙是灰的，别拿指甲乱刻哦。' },
        { id: 'c3b', at: 'progress', expr: 'point', text: '摸摸那些凸起来的，日子都压在里头了。' }
      ],
      4: [
        { id: 'c4a', at: 'enter', expr: 'smile', text: '到啦。我蹲这儿歇会儿，你随便看。' },
        { id: 'c4b', at: 'progress', expr: 'wave', text: '想说话就戳那个邮箱，我替你塞进门缝里。' }
      ]
    },
    reactions: {
      archNode: { id: 'r-node', expr: 'wave', text: '嘿，你按到它了，让它自己说。' },
      film: { id: 'r-film', expr: 'smile', text: '这帧我偷偷留的，给你看一眼。' },
      cmd: { id: 'r-cmd', expr: 'peek', text: '哦～偷偷开小灶？我装作没看见。' },
      copyEmail: { id: 'r-copy', expr: 'cheer', text: '塞进去了！回信记得也给我带颗糖。' },
      ticket: { id: 'r-ticket', expr: 'cheer', text: '嘿嘿，这张我藏了好久。' },
      scatterReturn: { id: 'r-return', expr: 'nod', text: '唔……它们又自己排好了，真没意思。' },
      rumbling: { id: 'r-rumble', expr: 'facepalm', text: '呜哇！捂眼睛！不许再喊那个词！' },
      petHover: { id: 'r-hover', expr: 'smile', text: '嗯？摸我脑袋干嘛，痒。' },
      petLeave: { id: 'r-leave', expr: 'wave', text: '这就走啦？哼，我可没等你。' },
      petScare: { id: 'r-scare', expr: 'surprise', text: '哇！慢点冲，差点被你吓飞！' },
      petPeek: { id: 'r-peek', expr: 'peek', text: '躲在旁边偷看我？被逮到了。' },
      petLinger: { id: 'r-linger', expr: 'think', text: '站这么久……是想让我陪你吗？' },
      petDrag: { id: 'r-drag', expr: 'surprise', text: '哎哎！拎我干嘛，我会晕的！' },
      petDouble: { id: 'r-double', expr: 'cheer', text: '耶！再来一下，我还没跳够！' },
      petSwipe: { id: 'r-swipe', expr: 'shake', text: '呼——一阵妖风，头发都吹乱了。' }
    },
    improv: [
      { expr: 'wave', text: '哎哎别戳我肚子！……好吧，再戳一下。' },
      { expr: 'think', text: '嘘，我刚才藏了一颗鸟蛋。' },
      { expr: 'smile', text: '别盯着我看，我会害羞的……才不会。' },
      { expr: 'point', text: '右上角那个门，我偷偷开过哦。' },
      { expr: 'nod', text: '我数三下哦，不点我就跑掉啦。' },
      { expr: 'cheer', text: '哼，其实这页我比他先发现的。' },
      { expr: 'sleepy', text: '才、才没打盹！我是在数鸟！' }
    ],
    qa: [
      { q: '这东西怎么玩？', expr: 'calm', a: '到处戳戳、划划、按按，坏了不怪我。' },
      { q: '带我溜到别处', expr: 'wave', a: '抓稳咯，我可要抄近路啦。' },
      { q: '你到底是谁呀？', expr: 'smile', a: '我呀，住这儿的小白。他把我画矮了，哼。' },
      { q: '回到角落去', expr: 'nod', a: '好吧好吧，我这就滚回去……才不是生气。', home: true }
    ]
  }
};
