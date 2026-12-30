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
    { num: '04', zh: '生活便签', en: 'Notes in Ash', id: 'ch-4' },
    { num: '05', zh: '网页总结', en: 'After the Credits', id: 'ch-5' }
  ],
  // 生活便签 / 记忆快照：初始 4 张记忆图 + 1 张纯文字，访客可在本地继续夹入
  notes: [
    { id: 'snap-1', title: 'qq音乐年度报告', date: '记忆快照 · 01', tag: '2026 听歌',
      body: ['INTJ-建筑师，年度歌曲 theDOGS，年度歌手泽野弘之。', '14676 分钟、1079 首，活跃时间总是周五深夜。'],
      image: 'assets/notes/qqmusic_annual.jpg', portrait: true },
    { id: 'snap-2', title: '皇室第一把平局', date: '记忆快照 · 02', tag: '对战',
      body: ['三冠对三冠，第一把就打成了平局。', '对面留下一句「淘气包还是乖宝宝」，被截图一起收进来了。'],
      image: 'assets/notes/royal_first_draw.jpg', portrait: true },
    { id: 'snap-3', title: '团建！', date: '记忆快照 · 03', tag: '一起',
      body: ['一桌海报、一桌零食与饮料。', '大家把脸藏在喜欢的那张海报后面，只露出一双眼睛。'],
      image: 'assets/notes/team_building.jpg' },
    { id: 'snap-4', title: '心脏撒撒给油', date: '记忆快照 · 04', tag: '联动',
      body: ['王者荣耀 × 进击的巨人：SPREAD YOUR WINGS OF FREEDOM IN THE GORGE!', '利威尔、米卡萨、艾伦都在这一张里。'],
      image: 'assets/notes/heart_oil.jpg', portrait: true },
    { id: 'snap-5', title: '留一点杂乱给自己', date: '记忆快照 · 05', tag: '邀请',
      body: ['点一下这张纸就能把它烧掉，下一张从没读过的里面随机出现。', '也可以点「留一张便签」，挑一张图、写一段话，夹进这叠纸里；便签只存在本机浏览器。'],
      image: '' }
  ],
  // 馆藏编年：一页一件，图文一一对应；图片在石膏墙上是会随光移动的浮雕
  chronicle: [
    { date: '2025', title: '西邮第七届 ACM 新生赛金奖', detail: '西安邮电大学第七届 ACM 程序设计新生赛，金奖。',
      image: 'assets/certs/cert_01_acm_freshman_gold.jpg', caption: '荣誉证书 · 新生赛金奖' },
    { date: '2025.09', title: '入学西安邮电大学', detail: '软件工程（本科），预计 2029.07 毕业；2025-2026 学年获校级三等奖学金与数模校赛三等奖。',
      image: 'assets/certs/cert_02_mathmod_school_third.jpg', caption: '西邮 · 校门与校徽' },
    { date: '2025', title: '第一条 TCP 连接', detail: '早期 Go 学习项目 go-：命令行聊天室，并发连接与 Redis 连接池。',
      image: 'assets/github/go-.png', caption: 'go- · 仓库快照' },
    { date: '2026.04', title: '蓝桥杯省级一等奖', detail: '第十七届蓝桥杯全国软件和信息技术专业人才大赛，C/C++ 程序设计大学 B 组陕西赛区一等奖。',
      image: 'assets/certs/cert_03_bluebridge_prov_first.jpg', caption: '获奖证书 · 省级一等奖' },
    { date: '2026.09', title: '数学建模省级二等奖', detail: '全国大学生数学建模竞赛，本科组陕西赛区二等奖。',
      image: 'assets/certs/cert_04_mathmod_shaanxi_second.jpg', caption: '获奖证书 · 省级二等奖' },
    { date: '2026', title: 'CSDN 技术博主', detail: '累计阅读量 5 万+，多次位列西安市作者周榜 TOP10；把自动化经营也写成了开源工具。',
      image: 'assets/github/csdn-auto-ops.png', caption: 'csdn-auto-ops · 仓库快照' },
    { date: '2026.10 — 2026.11', title: 'IM-Server 三层架构与容量验证', detail: 'WebSocket 3000+ 连接 · Kafka 异步消峰 · k6 单机 13,688 RPS / P99 7ms / 零错误。',
      image: 'assets/github/IM-Server.png', caption: 'IM-Server · 仓库快照' },
    { date: '2026.12.30', title: '10 个原创项目 · 28 stars', detail: 'mooc-shuake-assistant 8 · gin-mall 5 · IM-Server 3 · go- 3 · 其余 5 项合计 9。',
      image: 'assets/github/CYQ111999.png', caption: 'CYQ111999 · GitHub 主页' },
    { date: '2026', title: '7 个上游 PR，3 个已合并', detail: 'fillprompt #81/#82/#83 已合并；rook、seaweed-block、OpsiMate 4 个开放中。',
      image: 'assets/github/fillprompt.png', caption: 'fillprompt · 上游协作' }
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
      art: 'terminal',
      image: 'assets/github/mooc-shuake-assistant.png'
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
      art: 'code',
      image: 'assets/github/gin-mall.png'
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
      art: 'topology',
      image: 'assets/github/IM-Server.png'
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
      art: 'chat',
      image: 'assets/github/go-.png'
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
      art: 'wave',
      image: 'assets/github/bluebell.png'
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
      art: 'shield',
      image: 'assets/github/exam-review-tutor.png'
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
      art: 'exam',
      image: 'assets/github/exam-find-skill.png'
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
      art: 'focus',
      image: 'assets/github/QuietTick.png'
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
      art: 'lock',
      image: 'assets/github/shakelock.png'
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
      art: 'agent',
      image: 'assets/github/csdn-auto-ops.png'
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
    { label: '04 · 生活便签', action: 'goto', target: 'ch-4' },
    { label: '05 · 关于我', action: 'goto', target: 'ch-5' },
    { label: '复制邮箱 2028590195@qq.com', action: 'copy-email' },
    { label: '打开 GitHub · CYQ111999', action: 'open-github' },
    { label: 'rumbling · 惊散鸟群', action: 'rumbling' }
  ]
};
