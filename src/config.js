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
      },
    },

    /* ------- 章节定义 -------
       顺序 = 进度顺序；id 必须与 LS.chapters[id] 对应
    */
    chapters: [
      { id: 'meet',    title: '相 遇', subtitle: '那一天，风正好',       required: true  },
      { id: 'gallery', title: '时 光', subtitle: '一起走过的日子',       required: false },
      { id: 'game',    title: '拾 光', subtitle: '接住每一份心动',       required: true  },
      { id: 'flappy',  title: '同 行', subtitle: '让一颗心不再孤单',     required: true  },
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
