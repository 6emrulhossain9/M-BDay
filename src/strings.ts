export type Lang = 'en' | 'zh';

export type WishId =
  | 'moon'
  | 'plum'
  | 'crane'
  | 'koi'
  | 'rabbit'
  | 'lotus'
  | 'pine'
  | 'tea';

export interface WishItem {
  id: WishId;
  titleZh: string;
  en: string;
  zh: string;
}

export interface FortuneItem {
  id: number;
  titleZh: string;
  zh: string;
  en: string;
}

export interface LocaleStrings {
  htmlLang: string;
  pageTitle: string;
  skip: string;
  continue: string;
  close: string;
  mute: string;
  unmute: string;
  langToggleLabel: string;
  chapters: {
    ariaLabel: string;
    envelope: string;
    scroll: string;
    lanterns: string;
    noodles: string;
    fortune: string;
    cake: string;
    finale: string;
  };
  loading: {
    subtitle: string;
    srLabel: string;
  };
  countdown: {
    kicker: string;
    title: string;
    subtitle: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
  envelope: {
    headingZh: string;
    forPrefix: string;
    tapToOpen: string;
    opening: string;
    tapScrollHint: string;
  };
  scroll: {
    greetingZh: string;
    greetingEn: string;
    subtitle: string;
    cta: string;
  };
  lanterns: {
    headingZh: string;
    hint: string;
    hintAll: string;
    progressLabel: string;
    openLanternSr: string;
    openedLanternSr: string;
    revisitWishSr: string;
    recallHint: string;
    cta: string;
    allShimmer: string;
    nextWish: string;
  };
  noodles: {
    headingZh: string;
    title: string;
    copy: string;
    holdPrompt: string;
    holding: string;
    complete: string;
    progressSr: string;
    cta: string;
  };
  fortune: {
    headingZh: string;
    title: string;
    subtitle: string;
    tapCylinderHint: string;
    gradeLabel: string;
    shakeCta: string;
    shaking: string;
    drawAgain: string;
    seenLabel: string;
    cta: string;
    cardKicker: string;
  };
  cake: {
    headingZh: string;
    makeWish: string;
    wishPrompt: string;
    privacyNote: string;
    useMic: string;
    tapToBlow: string;
    tapCandleSr: string;
    calibrating: string;
    blowNow: string;
    listening: string;
    breathMeter: string;
    candlesLeft: string;
    allOut: string;
    cancelMic: string;
    errors: {
      denied: string;
      noMic: string;
      inAppBrowser: string;
      slow: string;
      interrupted: string;
      unsupported: string;
    };
  };
  finale: {
    headingZh: string;
    letterHeading: string;
    letterParagraphs: readonly string[];
    letterGreeting: string;
    mottoZh: string;
    mottoEn: string;
    saveKeepsake: string;
    savingKeepsake: string;
    keepsakeSaved: string;
    watchAgain: string;
    replay: string;
    playVoice: string;
    pauseVoice: string;
    voiceMissing: string;
    tapSkyHint: string;
  };
  error: {
    title: string;
    body: string;
    restart: string;
  };
  fallbackNotice: string;
}

export const WISHES: readonly WishItem[] = [
  {
    id: 'moon',
    titleZh: '明月相伴',
    en: 'May the moon light every road you walk.',
    zh: '愿明月照亮你走的每一条路。',
  },
  {
    id: 'plum',
    titleZh: '傲雪梅香',
    en: 'May you bloom bravely, even in cold seasons.',
    zh: '愿你在寒冷的季节里，也能勇敢绽放。',
  },
  {
    id: 'crane',
    titleZh: '健康平安',
    en: 'May health and calm always stay close to you.',
    zh: '愿健康与安宁常伴你左右。',
  },
  {
    id: 'koi',
    titleZh: '锦鲤好运',
    en: 'May good luck swim your way all year.',
    zh: '愿好运一整年都向你游来。',
  },
  {
    id: 'rabbit',
    titleZh: '温柔以待',
    en: 'May the world be gentle with you.',
    zh: '愿世界温柔待你。',
  },
  {
    id: 'lotus',
    titleZh: '清莲静心',
    en: 'May your heart find quiet joy.',
    zh: '愿你的心常有宁静的欢喜。',
  },
  {
    id: 'pine',
    titleZh: '步步高升',
    en: 'May every step take you higher.',
    zh: '愿你每一步都走向更高处。',
  },
  {
    id: 'tea',
    titleZh: '友情如茶',
    en: 'May our friendship grow richer, like good tea.',
    zh: '愿我们的友谊像好茶一样，越品越香。',
  },
] as const;

export const FORTUNES: readonly FortuneItem[] = [
  {
    id: 0,
    titleZh: '心想事成',
    zh: '愿你心中所愿，皆能如愿以偿。',
    en: 'May every wish you hold come true.',
  },
  {
    id: 1,
    titleZh: '万事如意',
    zh: '愿万事顺心，事事如意。',
    en: 'May everything go your way.',
  },
  {
    id: 2,
    titleZh: '平安喜乐',
    zh: '愿你日日平安，常有欢喜。',
    en: 'Peace and joy, every day.',
  },
  {
    id: 3,
    titleZh: '笑口常开',
    zh: '愿你常有欢笑，心中明亮。',
    en: 'May you always have reasons to laugh.',
  },
  {
    id: 4,
    titleZh: '前程似锦',
    zh: '愿前路灿烂，未来似锦。',
    en: 'A future as bright as brocade.',
  },
  {
    id: 5,
    titleZh: '好运连连',
    zh: '愿好运常伴，喜事连连。',
    en: 'May your good luck keep coming.',
  },
  {
    id: 6,
    titleZh: '天天开心',
    zh: '愿你每天都有值得开心的小事。',
    en: 'Be happy every single day.',
  },
  {
    id: 7,
    titleZh: '友谊长存',
    zh: '愿我们的友谊岁岁相伴，历久弥新。',
    en: 'May our friendship last forever.',
  },
] as const;

export const STRINGS: Record<Lang, LocaleStrings> = {
  en: {
    htmlLang: 'en',
    pageTitle: 'A lantern night for you · 为你点灯',
    skip: 'Continue',
    continue: 'Continue',
    close: 'Close',
    mute: 'Mute sound',
    unmute: 'Unmute sound',
    langToggleLabel: 'Switch language',
    chapters: {
      ariaLabel: 'Lantern night chapters',
      envelope: 'Invitation',
      scroll: 'Greeting',
      lanterns: 'Lanterns',
      noodles: 'Noodles',
      fortune: 'Fortune',
      cake: 'Candles',
      finale: 'Finale',
    },
    loading: {
      subtitle: 'Lighting the river lanterns',
      srLabel: 'Preparing your lantern night',
    },
    countdown: {
      kicker: '为你留一盏灯',
      title: 'A quiet lantern night awaits',
      subtitle: 'The lanterns will rise when the day arrives.',
      days: 'Days',
      hours: 'Hours',
      minutes: 'Min',
      seconds: 'Sec',
    },
    envelope: {
      headingZh: '亲启',
      forPrefix: 'For',
      tapToOpen: 'Unroll your letter',
      opening: 'Unrolling...',
      tapScrollHint: 'Tap the scroll or press below to begin',
    },
    scroll: {
      greetingZh: '生日快乐',
      greetingEn: 'Happy Birthday, Feng Meng',
      subtitle: 'December 29 · A lantern night over the river',
      cta: 'Begin the night',
    },
    lanterns: {
      headingZh: '万家灯火',
      hint: 'Tap a glowing lantern to open its wish.',
      hintAll: 'Every wish now shines in the sky.',
      progressLabel: 'wishes opened',
      openLanternSr: 'Open wish lantern',
      openedLanternSr: 'Opened wish lantern',
      revisitWishSr: 'Revisit opened wish',
      recallHint: 'Tap any glowing gold dot to revisit its wish',
      cta: 'Continue',
      allShimmer: 'All eight lanterns now light the night.',
      nextWish: 'Release to the sky',
    },
    noodles: {
      headingZh: '长寿面',
      title: 'Longevity noodles',
      copy: 'One long noodle for a long, happy life. Lift it gently, it never breaks.',
      holdPrompt: 'Press and hold to lift',
      holding: 'Lifting gently...',
      complete: 'A long, bright year ahead.',
      progressSr: 'Noodle lift progress',
      cta: 'Continue',
    },
    fortune: {
      headingZh: '求签',
      title: 'Draw a bamboo fortune',
      subtitle: 'Shake the cylinder to see what the new year brings.',
      tapCylinderHint: 'Tap the bamboo cylinder or shake below',
      gradeLabel: '上上签 · Supreme Blessing',
      shakeCta: 'Shake the cylinder',
      shaking: 'Drawing a stick...',
      drawAgain: 'Draw again',
      seenLabel: 'drawn',
      cta: 'Continue',
      cardKicker: '为你求得一签 · A fortune for you',
    },
    cake: {
      headingZh: '许愿吹灯',
      makeWish: 'Make a wish',
      wishPrompt: 'Close your eyes for a moment, then blow out the candles.',
      privacyNote:
        'Your sound is only used live on this device. Nothing is recorded or sent.',
      useMic: 'Use microphone',
      tapToBlow: 'Tap to blow',
      tapCandleSr: 'Blow out candle',
      calibrating: 'Get ready…',
      blowNow: 'Blow now!',
      listening: 'Listening gently for your breath',
      breathMeter: 'Breath strength',
      candlesLeft: 'candles lit',
      allOut: 'Your wish is on its way.',
      cancelMic: 'Stop microphone',
      errors: {
        denied:
          'Microphone access was turned off. You can tap to blow out the candles instead.',
        noMic:
          'No microphone was found on this device. You can tap to blow out the candles instead.',
        inAppBrowser:
          'This in-app browser may block microphone access. Open in Safari or Chrome, or tap to blow out the candles.',
        slow:
          'Still waiting for microphone permission. You can tap the candles anytime.',
        interrupted:
          'Audio was interrupted. Tap to try again or blow out the candles by tapping.',
        unsupported:
          'Microphone listening is unavailable here. You can tap to blow out the candles instead.',
      },
    },
    finale: {
      headingZh: '岁岁平安',
      letterHeading: 'A letter for you',
      letterGreeting: 'Dear Feng Meng,',
      letterParagraphs: [
        'Happy birthday! I built this little lantern night just for you, because an ordinary message felt too small. Every lantern carries a wish I truly mean. May your new year be full of good health, kind people, brave dreams and many reasons to laugh.',
        'Thank you for being my friend.',
      ],
      mottoZh: '年年有今日，岁岁有今朝',
      mottoEn: 'May this happy day return every year',
      saveKeepsake: 'Save keepsake card',
      savingKeepsake: 'Creating card…',
      keepsakeSaved: 'Saved to your device',
      watchAgain: 'Watch fireworks again',
      replay: 'Replay from the start',
      playVoice: 'Play my voice message',
      pauseVoice: 'Pause voice message',
      voiceMissing: 'No voice message file was found.',
      tapSkyHint: 'Tap the sky to launch a firework',
    },
    error: {
      title: 'A lantern drifted off course',
      body: 'Something unexpected happened. Please restart the night to continue.',
      restart: 'Restart',
    },
    fallbackNotice: 'Classic 2D lantern view active',
  },
  zh: {
    htmlLang: 'zh-Hans',
    pageTitle: 'A lantern night for you · 为你点灯',
    skip: '继续',
    continue: '继续',
    close: '关闭',
    mute: '静音',
    unmute: '开启声音',
    langToggleLabel: '切换语言',
    chapters: {
      ariaLabel: '灯会篇章进度',
      envelope: '亲启',
      scroll: '祝辞',
      lanterns: '花灯',
      noodles: '寿面',
      fortune: '求签',
      cake: '吹灯',
      finale: '岁岁',
    },
    loading: {
      subtitle: '正在为你点亮河灯',
      srLabel: '正在准备灯会',
    },
    countdown: {
      kicker: '为你留一盏灯',
      title: '一场安静的灯会正在等待',
      subtitle: '等到那一天，千灯便会为你升起。',
      days: '天',
      hours: '时',
      minutes: '分',
      seconds: '秒',
    },
    envelope: {
      headingZh: '亲启',
      forPrefix: '致',
      tapToOpen: '展开祝福',
      opening: '正在展开……',
      tapScrollHint: '轻点卷轴或下方按钮开启今夜',
    },
    scroll: {
      greetingZh: '生日快乐',
      greetingEn: 'Happy Birthday, Feng Meng',
      subtitle: '十二月二十九日 · 河畔灯会',
      cta: '开启灯会',
    },
    lanterns: {
      headingZh: '万家灯火',
      hint: '轻点一盏灯笼，拆开里面的祝愿。',
      hintAll: '八盏心愿灯已全部点亮夜空。',
      progressLabel: '已开启心愿',
      openLanternSr: '开启心愿灯笼',
      openedLanternSr: '已开启的心愿灯笼',
      revisitWishSr: '重温已开启的心愿',
      recallHint: '轻点下方亮起的金点，可随时重温心愿',
      cta: '继续',
      allShimmer: '八盏花灯已升空，为你照亮今夜。',
      nextWish: '放飞至夜空',
    },
    noodles: {
      headingZh: '长寿面',
      title: '一碗长寿面',
      copy: '一碗长寿面，愿你健康长寿、快乐常在。',
      holdPrompt: '长按轻轻挑起面条',
      holding: '正在轻轻挑起……',
      complete: '愿你新的一岁绵长顺遂。',
      progressSr: '挑起长寿面进度',
      cta: '继续',
    },
    fortune: {
      headingZh: '求签',
      title: '摇一支好运签',
      subtitle: '轻摇签筒，看看新的一岁会带来什么祝福。',
      tapCylinderHint: '轻点竹签筒或点击下方按钮求签',
      gradeLabel: '上上签 · 吉祥如意',
      shakeCta: '摇一摇签筒',
      shaking: '竹签作响……',
      drawAgain: '再求一签',
      seenLabel: '已抽签',
      cta: '继续',
      cardKicker: '为你求得一签',
    },
    cake: {
      headingZh: '许愿吹灯',
      makeWish: '许个愿',
      wishPrompt: '静下心许个愿，然后吹灭蜡烛。',
      privacyNote: '声音只在你的设备上实时使用，不会录音，也不会发送。',
      useMic: '使用麦克风',
      tapToBlow: '点击吹蜡烛',
      tapCandleSr: '吹灭这支蜡烛',
      calibrating: '准备好……',
      blowNow: '吹吧！',
      listening: '正在轻听你的吹气',
      breathMeter: '吹气强度',
      candlesLeft: '支蜡烛亮着',
      allOut: '心愿正在飞向夜空。',
      cancelMic: '关闭麦克风',
      errors: {
        denied: '麦克风权限已关闭，你可以直接点击吹灭蜡烛。',
        noMic: '未检测到麦克风，你可以直接点击吹灭蜡烛。',
        inAppBrowser:
          '当前应用内浏览器可能不支持麦克风，请用 Safari 或 Chrome 打开，或直接点击吹蜡烛。',
        slow: '仍在等待麦克风授权，你也可以随时点击吹蜡烛。',
        interrupted: '音频被中断，请重试或直接点击吹灭蜡烛。',
        unsupported: '当前环境不支持麦克风监听，你可以直接点击吹灭蜡烛。',
      },
    },
    finale: {
      headingZh: '岁岁平安',
      letterHeading: '写给你的一封信',
      letterGreeting: '亲爱的 Feng Meng：',
      letterParagraphs: [
        '生日快乐！普通的一句祝福装不下我的心意，所以我为你做了这个小小的灯会。每一盏灯里，都是我真心的祝愿。愿你新的一岁身体健康，遇见温暖的人，勇敢追梦，天天开心。',
        '谢谢你做我的朋友。',
      ],
      mottoZh: '年年有今日，岁岁有今朝',
      mottoEn: '愿这份喜悦岁岁常在',
      saveKeepsake: '保存纪念贺卡',
      savingKeepsake: '正在绘制贺卡……',
      keepsakeSaved: '已保存到设备',
      watchAgain: '再看一次烟花',
      replay: '从头重看',
      playVoice: '播放我的语音',
      pauseVoice: '暂停语音',
      voiceMissing: '暂未找到语音文件。',
      tapSkyHint: '轻点夜空放烟花',
    },
    error: {
      title: '灯影走偏了一点点',
      body: '出现了一点小状况，请重新开启这场灯会。',
      restart: '重新开始',
    },
    fallbackNotice: '已启用静谧二维灯影模式',
  },
};
