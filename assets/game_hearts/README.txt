把 20 张照片放在这里，命名：

  game_heart_1.jpg
  game_heart_2.jpg
  ...
  game_heart_20.jpg

然后打开  src/config.js  ，把：

  gameHearts: {
    useImage: false,
    ...
  }

改为：

  gameHearts: {
    useImage: true,
    ...
  }

刷新页面即可生效。没有图片 / 开关为 false 时会用色块占位。
