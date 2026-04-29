/* ========================================================
   config.js — 个性化配置（**你主要修改这里**）
   ========================================================= */
(function () {
  const LS = window.LoveStory;

  LS.config = {
    /* ------- 基本信息 ------- */
    names: {
      self:    '他',        // 你的称呼
      partner: '她',        // 对象的称呼
    },

    // 相识起始日（YYYY-MM-DD）— HUD 会显示"相识第 N 天"
    startDate: '2020-05-20',

    /* ------- 主题色 ------- */
    theme: {
      primary: '#ff8a3d',
      accent:  '#ff4d6d',
    },

    /* ------- 资源引用 -------
       后期把 PNG 放到对应子目录，然后把 type 改成 'image'，填上 src。
       组件会自动切换显示 PNG；在此之前使用 SVG 占位。      */
    assets: {
      characters: {
        // 当前章节 1 里飞机上那个小孩，未来要换成你们的形象
        kid:     { type: 'svg' /*, src: 'assets/characters/kid.png'     */ },
        partner: { type: 'svg' /*, src: 'assets/characters/partner.png' */ },
      },

      // 章节 2 照片墙：添加照片只需要在这里追加条目
      photos: [
        // { src: 'assets/photos/001.jpg', date: '2020-05-20', caption: '初次相遇' },
        // { src: 'assets/photos/002.jpg', date: '2020-08-12', caption: '第一次旅行' },
      ],

      backgrounds: {
        meet:    null,       // 留空则用 CSS 渐变；或填 'assets/backgrounds/meet.jpg'
        gallery: null,
        game:    null,
        finale:  null,
      },

      audio: {
        bgm: null,           // 'assets/audio/bgm.mp3'
        sfx: {
          catch:  null,      // 'assets/audio/catch.mp3'
          arrive: null,
        },
      },

      /* ------- 章节 3 · 接爱心小游戏的图文 -------
         每接一颗心，按顺序弹出一张图 + 一句文案。
         - 图片后续放到 ./assets/game_hearts/，命名 game_heart_1.jpg ... game_heart_20.jpg
         - 文案后续放到 ./assets/game_heart.md，每行一句（共 20 行）
         目前暂用色块 + "wenben_N" 占位
      */
      gameHearts: {
        goal: 20,
        useImage: false,                                    // 未来拿到 PNG 后改为 true
        imageSrc: 'assets/game_hearts/game_heart_{n}.jpg',  // {n} = 1 ~ 20
        textFile: 'assets/game_heart.md',                   // （预留）后期自动读取
        /* 把 20 句文案填到下面的数组里即可立即生效；为空时显示占位 "wenben_N" */
        texts: [
          // 'wenben_1',
          // 'wenben_2',
          // ... 共 20 条
        ],
        popupDuration: 1800, // 弹窗总时长（毫秒）

        /*
          拾光 · 记录模式通关后展示的叙事与数据统计（可随时改数字/文案）
        */
        pickupStory: {
          introLines: [
            '五年来，即使我们身各一方',
            '心也永远连接在一起😘',
            '在那些不曾见面的日子里',
            '最开心的事，莫过于收到你的短信❤️',
          ],
          statsTitle: '五年来 · 我们的记录😇',
          /** 分项：文案与数字分开，便于本地化格式 */
          items: [
            {
              key: 'msgTotal',
              title: '互发短信',
              value: 456726,
              unit: '条',
              note: '打败 100% 的情侣！😍',
            },
            {
              key: 'streak',
              title: '最长连续聊天',
              value: 271,
              unit: '天',
              note: '起来续火花！😚',
            },
            {
              key: 'busiestDay',
              title: '最活跃的一天',
              value: 2885,
              unit: '条',
              note: '你是我最好的「聊天搭子」！🤩',
            },
            {
              key: 'callHours',
              title: '总通话时长',
              valueDecimal: 1316.7,
              unit: '小时',
              note: '感谢无线电🥰',
            },
          ],
          /** 底部「谁发多少」（与上面总数可独立，按你们统计填） */
          tallySelf: 214050,
          /* 若与真实统计不一致，请只改这里 */
          tallyPartner: 2260433,
          tallyNote: '有无数的事情想和对方分享。',
        },
      },

      /*
        「同行」· 记录通关后：叙事 → 负面情绪词安抚 → 成就页
       */
      flappyStory: {
        introLines: [
          '五年来，',
          '我们有太多的烦恼',
          '我们也有过大大小小的争吵',
          '但是每一次都让我们的心靠得更近',
          '让我们更有勇气去面对未来的挫折',
          '我们都在用自己的方式',
          '让另一颗心，免于哀伤',
        ],
        wordPhaseHint: '快速点击负面情绪词语，安抚另一半的心灵',
        tapsPerWord: 5,
        achievementTitle: '心与心 · 记录',
        achievementItems: [
          {
            title: '吵架之后和好的概率',
            value: '100%',
            unit: '',
            note: '比起伤一颗心，我们更懂得如何修复一颗心❤️‍🩹',
          },
          {
            title: '吵架时说的过于过分的话',
            value: '0',
            unit: '次',
            note: '气话都是说给鬼听的，情话才是说给人听的',
          },
          {
            title: '吵架之后更了解对方',
            value: '25',
            unit: '%',
            note: '更加走进你的心💘',
          },
        ],
        closingQuotes: [
          '吵架不是目的，我只是想让你更在意我一些',
          '生气不是手段，而是表达被冷落的事实',
          '每一次更深入的交流，都只会让我们更加深爱彼此',
        ],
      },
    },

    /* ------- 章节定义 -------
       顺序 = 进度顺序；id 必须与 LS.chapters[id] 对应
    */
    chapters: [
      { id: 'meet',    title: '相 遇', subtitle: '那一天，风正好',       required: true  },
      { id: 'gallery', title: '时 光', subtitle: '一起走过的日子',       required: false },
      { id: 'game',    title: '拾 光', subtitle: '接住每一份心动',       required: true  },
      { id: 'flappy',  title: '同 行', subtitle: '让一颗心免于哀伤',     required: true  },
      { id: 'secrets', title: '秘 密', subtitle: '那些不曾说出口的优点', required: true  },
      { id: 'merge',   title: '未 来', subtitle: '一点一点，拼出我们',   required: true  },
      { id: 'finale',  title: '余 生', subtitle: '继续走下去吧',         required: false },
    ],
  };

  // 计算相识天数
  LS.config.daysSince = () => {
    const start = new Date(LS.config.startDate);
    const now   = new Date();
    return Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
  };
})();
