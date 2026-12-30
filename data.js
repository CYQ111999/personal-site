/* 唯一事实来源：所有文案、数字、链接集中于此。
 * 核对来源：GitHub主页优化/profile-README.md、resume-review/content.txt
 * 数据复核日期：2026-12-14（stars）/ 2026-12-30（页面制作）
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
    { num: '02', zh: '那堂架构课', en: 'The Architecture Lesson', id: 'ch-2' },
    { num: '03', zh: '流星夜', en: 'A Night of Meteors', id: 'ch-3' },
    { num: '04', zh: '放映室', en: 'In the Projection Room', id: 'ch-4' },
    { num: '05', zh: '馆藏编年', en: 'Chronicle in Plaster', id: 'ch-5' },
    { num: '06', zh: '关于我', en: 'After the Credits', id: 'ch-6' }
  ],
  // 馆藏编年：仅收录 profile-README.md 与 resume-review/content.txt 可核实事实，未知月份只写年份
  chronicle: [
    { date: '2025.09', title: '入学西安邮电大学', detail: '软件工程（本科），预计 2029.07 毕业', chapter: 'ch-6', image: 'assets/plate_gate.jpg' },
    { date: '2025', title: '第一条 TCP 连接', detail: '早期 Go 学习项目 go-：命令行聊天室，并发连接与 Redis 连接池', chapter: 'ch-4', url: 'https://github.com/CYQ111999/go-', image: 'assets/plate_terminal.jpg' },
    { date: '2025-2026 学年', title: '校级三等奖学金', detail: '西安邮电大学校级奖学金', chapter: 'ch-6', image: 'assets/plate_medal.jpg' },
    { date: '2026.04', title: '蓝桥杯省级一等奖', detail: '全国软件和信息技术专业人才大赛（C/C++ 程序设计）', chapter: 'ch-6', image: 'assets/plate_laurelStar.jpg' },
    { date: '2026.09', title: '数学建模省级二等奖', detail: '全国大学生数学建模竞赛', chapter: 'ch-6', image: 'assets/plate_book.jpg' },
    { date: '2026', title: 'CSDN 技术博主', detail: '累计阅读量 5 万+，多次位列西安市作者周榜 TOP10', chapter: 'ch-6', image: 'assets/plate_pen.jpg' },
    { date: '2026.10 — 2026.11', title: 'IM-Server 三层架构与容量验证', detail: 'WebSocket 3000+ 连接 · Kafka 异步消峰 · k6 单机 13,688 RPS / P99 7ms / 零错误', chapter: 'ch-2', url: 'https://github.com/CYQ111999/IM-Server', image: 'assets/plate_topology.jpg' },
    { date: '2026.12.14', title: '5 个原创项目 · 19 stars', detail: 'mooc-shuake-assistant 7 · gin-mall 4 · go- 3 · IM-Server 3 · bluebell 2', chapter: 'ch-4', image: 'assets/plate_reel.jpg' },
    { date: '2026', title: '7 个上游 PR，3 个已合并', detail: 'fillprompt #81/#82/#83 已合并；rook、seaweed-block、OpsiMate 4 个开放中', chapter: 'ch-3', url: 'https://github.com/haritel97/fillprompt/pull/81', image: 'assets/plate_merge.jpg' }
  ],
  hero: {
    narrative: '由无数并发的消息与连接，汇聚成能够承受压力的系统。',
    hint: '划过鸟群',
    scroll: '滚动进入',
    detail: '千万只飞鸟聚成一头鲸，正如无数 goroutine 与消息流汇聚成一套分布式系统。'
  },
  stats: {
    originalRepos: 5,
    totalStars: 19,
    starsDate: '2026-12-14',
    followers: 5,
    prTotal: 7,
    prMerged: 3,
    csdnReads: '5 万+',
    csdnRank: '西安市作者周榜 TOP10'
  },
  starBreakdown: [
    { repo: 'mooc-shuake-assistant', stars: 7 },
    { repo: 'gin-mall', stars: 4 },
    { repo: 'go-', stars: 3 },
    { repo: 'IM-Server', stars: 3 },
    { repo: 'bluebell', stars: 2 }
  ],
  awards: [
    { date: '2026.04', title: '蓝桥杯全国软件和信息技术专业人才大赛（C/C++ 程序设计）', level: '省级一等奖' },
    { date: '2026.09', title: '全国大学生数学建模竞赛', level: '省级二等奖' },
    { date: '2025-2026 学年', title: '校级奖学金', level: '三等奖学金' }
  ],
  // 第二章：架构手绘节点（全部来自 IM-Server 已核实内容）
  architecture: {
    intro: '一套即时通讯系统如何分层：把连接、消息与存储拆开，再让它们以可验证的顺序协作。',
    quote: '把一条消息的路径一笔笔描出来。',
    layers: ['接入层', '逻辑层', '存储层'],
    nodes: [
      {
        id: 'ws',
        x: 16, y: 30,
        label: 'WebSocket 网关',
        layer: '接入层',
        red: true,
        metric: '单实例 3000+ 并发连接',
        summary: '承载长连接与实时推送，心跳保活、断线重连；连接层与业务层解耦，网关无状态可水平扩容。',
        stack: 'WebSocket · Go · Docker'
      },
      {
        id: 'grpc',
        x: 40, y: 22,
        label: 'RPC 业务服务',
        layer: '逻辑层',
        red: false,
        metric: '用户 · 关系链 · 群组 · 消息 · 会话',
        summary: 'gRPC/Protobuf 承载核心业务，把接入与存储之间的逻辑拆成可独立演进的服务。',
        stack: 'Go · gRPC · Protobuf · etcd'
      },
      {
        id: 'kafka',
        x: 40, y: 52,
        label: 'Kafka 异步消峰',
        layer: '逻辑层',
        red: true,
        metric: '落库与投递分离',
        summary: '消息经 Kafka 异步解耦，削平写入峰值；落库与实时投递分成两条独立路径，避免相互阻塞。',
        stack: 'Kafka · Go'
      },
      {
        id: 'seq',
        x: 62, y: 34,
        label: '推拉结合 + 会话 seq',
        layer: '逻辑层',
        red: true,
        metric: '单调递增序号 · 增量补拉',
        summary: '在线实时推送，离线按游标增量拉取；会话级单调递增 seq 保证顺序，客户端按 seq 去重排序，发现断档主动补拉。群聊写扩散，大群降级读扩散。',
        stack: 'Go · MongoDB · Redis'
      },
      {
        id: 'cache',
        x: 62, y: 66,
        label: 'Redis + 本地缓存',
        layer: '存储层',
        red: true,
        metric: '两级缓存挡热点读',
        summary: 'Redis 与进程内本地缓存组成两级缓存，挡住在线状态与热点资料的高频读请求。',
        stack: 'Redis · Go'
      },
      {
        id: 'store',
        x: 84, y: 46,
        label: '持久化与治理',
        layer: '存储层',
        red: false,
        metric: 'etcd · MinIO · Prometheus',
        summary: 'MongoDB 承载消息存储，etcd 做服务注册发现，MinIO 存对象文件，Prometheus 做指标观测。',
        stack: 'MongoDB · etcd · MinIO · Prometheus'
      },
      {
        id: 'k6',
        x: 84, y: 76,
        label: 'k6 阶梯加压',
        layer: '容量验证',
        red: true,
        metric: '13,688 RPS · P99 7ms · 零错误',
        summary: '用 k6 阶梯加压定位容量拐点；单机压测达到 13,688 RPS、P99 7ms、零错误。',
        stack: 'k6 · Prometheus · Docker'
      }
    ]
  },
  // 第三章：7 个上游 PR（3 已合并 / 4 开放中）
  prs: [
    {
      repo: 'haritel97/fillprompt', num: 81, state: 'merged', orbit: 0, angle: 205,
      title: 'fix(a11y): mark selected filter chips with aria-current',
      cause: '选中态筛选 chip 缺少无障碍语义，读屏器无法分辨当前选中项。',
      patch: '为 16 个选中筛选 chip 补 aria-current；PR 明确披露 AI 辅助，由维护者 haritel97 合并。',
      url: 'https://github.com/haritel97/fillprompt/pull/81'
    },
    {
      repo: 'haritel97/fillprompt', num: 82, state: 'merged', orbit: 1, angle: 330,
      title: 'feat(404): link to main sections',
      cause: '404 页面缺少主要栏目入口，且 i18n 文案不完整。',
      patch: '补齐 6 个主要入口链接与 i18n 文案，已由上游合并。',
      url: 'https://github.com/haritel97/fillprompt/pull/82'
    },
    {
      repo: 'haritel97/fillprompt', num: 83, state: 'merged', orbit: 0, angle: 75,
      title: 'test: cover modelLogoKey()',
      cause: '模型 logo 映射函数缺少覆盖新模型前缀与兜底分支的测试。',
      patch: '增加数据驱动测试，覆盖新模型前缀与 Any ... 兜底；已由上游合并。',
      url: 'https://github.com/haritel97/fillprompt/pull/83'
    },
    {
      repo: 'rook/rook', num: 19000, state: 'open', orbit: 2, angle: 140,
      title: 'Pod 日志跟随与容器启动竞态',
      cause: '清理 Pod 日志跟随过程中，容器启动与跟随停止存在时序竞态。',
      patch: '调整日志跟随的生命周期判断，避免清理阶段误跟或漏掉容器启动事件。',
      url: 'https://github.com/rook/rook/pull/19000'
    },
    {
      repo: 'rook/rook', num: 19001, state: 'open', orbit: 1, angle: 250,
      title: 'Ready 状态写入冲突未触发 requeue',
      cause: 'Ready 状态写入发生资源版本冲突时，控制器没有重新入队。',
      patch: '识别写入冲突并显式 requeue，使状态收敛到期望值。',
      url: 'https://github.com/rook/rook/pull/19001'
    },
    {
      repo: 'seaweedfs/seaweed-block', num: 1065, state: 'open', orbit: 3, angle: 25,
      title: '原子指针修复测试时钟 seam data race',
      cause: '测试时钟 seam 在并发读写下触发 data race。',
      patch: '使用原子指针替换非同步读写，消除竞态。',
      url: 'https://github.com/seaweedfs/seaweed-block/pull/1065'
    },
    {
      repo: 'OpsiMate/OpsiMate', num: 1498, state: 'open', orbit: 2, angle: 315,
      title: '告警筛选侧栏可拖拽并持久化宽度',
      cause: '告警筛选侧栏宽度固定，无法按屏幕与排查习惯调整。',
      patch: '加入拖拽调整与宽度持久化；PR 明确披露 AI 辅助，人工逐项复核后提交。',
      url: 'https://github.com/OpsiMate/OpsiMate/pull/1498'
    }
  ],
  meteorPoem: [
    '在陌生的代码库里定位问题',
    '读根因，写测试，改补丁',
    'AI 辅助铺开第一道光路',
    '提交前，逐项人工复核',
    '七次掷向夜空，三次被接住'
  ],
  // 第四章：5 个真实项目
  projects: [
    {
      id: 'im-server',
      name: 'IM-Server',
      year: '2026',
      stars: 3,
      tagline: '千万条并发消息，如何各归其位',
      description: '基于 OpenIM Server v3.8 二次开发，按接入层—逻辑层—存储层拆分；保留 Apache-2.0 归属，完成模块剥离、注释中文化与中文文档重构。WebSocket 网关单实例 3000+ 并发连接，Kafka 异步消峰、落库与投递分离，推拉结合 + 会话 seq 增量补拉，Redis + 本地缓存两级缓存；k6 单机 13,688 RPS、P99 7ms、零错误。',
      stack: 'Go · gRPC · Kafka · MongoDB · Redis · WebSocket · etcd · MinIO · Prometheus · Docker · k6',
      url: 'https://github.com/CYQ111999/IM-Server',
      art: 'topology'
    },
    {
      id: 'gin-mall',
      name: 'gin-mall',
      year: '2026',
      stars: 4,
      tagline: '每一次下单，都要经得起并发与越权检验',
      description: '从零手写的电商后端 API，覆盖用户、商品、购物车、地址与订单模块；实践事务与库存原子扣减、幂等支付，以及地址与购物车接口的 user_id 越权防护。',
      stack: 'Go · Gin · GORM · MySQL · JWT',
      url: 'https://github.com/CYQ111999/gin-mall',
      art: 'code'
    },
    {
      id: 'bluebell',
      name: 'bluebell',
      year: '2026',
      stars: 2,
      tagline: '热度、秩序与一次投票的往返',
      description: '社区/博客类后端，覆盖注册登录、发帖浏览与投票；使用 JWT、Redis 有序集合维护热度、雪花 ID 与统一响应码。',
      stack: 'Go · Gin · MySQL · Redis · JWT',
      url: 'https://github.com/CYQ111999/bluebell',
      art: 'wave'
    },
    {
      id: 'mooc-shuake-assistant',
      name: 'mooc-shuake-assistant',
      year: '2026',
      stars: 7,
      tagline: '双击即用的浏览器自动化，把重复交给机器',
      description: '面向中国大学 MOOC 数据结构与算法课程的自动化工具；Python + Playwright，双击即用，内置题库、离线依赖与提交保护。当前 stars 最高的原创仓库。',
      stack: 'Python · Playwright',
      url: 'https://github.com/CYQ111999/mooc-shuake-assistant',
      art: 'terminal'
    },
    {
      id: 'go-',
      name: 'go-',
      year: '2025',
      stars: 3,
      tagline: '从一条 TCP 连接开始理解并发',
      description: '早期 Go 学习项目：基于 TCP 的命令行聊天室，练习并发连接处理与 Redis 连接池。',
      stack: 'Go · TCP · Redis',
      url: 'https://github.com/CYQ111999/go-',
      art: 'chat'
    }
  ],
  about: {
    csdn: 'CSDN 技术博主，累计阅读量 5 万+，多次位列西安市作者周榜 TOP10。',
    githubLine: '5 个原创项目，合计 19 stars（2026-12-14 复核），5 followers；向 4 个上游项目提交 7 个 PR，3 个已合并。',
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
    { label: '02 · 那堂架构课', action: 'goto', target: 'ch-2' },
    { label: '03 · 流星夜', action: 'goto', target: 'ch-3' },
    { label: '04 · 放映室', action: 'goto', target: 'ch-4' },
    { label: '05 · 馆藏编年', action: 'goto', target: 'ch-5' },
    { label: '06 · 关于我', action: 'goto', target: 'ch-6' },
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
        { id: 'c2a', at: 'enter', expr: 'calm', text: '这页的线自己会画，先画哪笔我不说。' }
      ],
      3: [
        { id: 'c3a', at: 'enter', expr: 'calm', text: '那些不是星星哦。点一个，看它掉哪儿去。' },
        { id: 'c3b', at: 'progress', expr: 'smile', text: '这几颗还在半路贪玩，没回来呢。' }
      ],
      4: [
        { id: 'c4a', at: 'enter', expr: 'calm', text: '胶片自己会跑，拽住它它就赖着不走。' }
      ],
      5: [
        { id: 'c5a', at: 'enter', expr: 'calm', text: '这面墙是灰的，别拿指甲乱刻哦。' },
        { id: 'c5b', at: 'progress', expr: 'point', text: '摸摸那些凸起来的，日子都压在里头了。' }
      ],
      6: [
        { id: 'c6a', at: 'enter', expr: 'smile', text: '到啦。我蹲这儿歇会儿，你随便看。' },
        { id: 'c6b', at: 'progress', expr: 'wave', text: '想说话就戳那个邮箱，我替你塞进门缝里。' }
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
