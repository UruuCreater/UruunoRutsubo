/**
 * うるうのるつぼ - 掲載ゲームデータ
 * 新しいゲームを公開した際は、この配列にオブジェクトを追加するだけでカードが自動生成されます。
 */
window.URUU_GAMES = [
  {
    id: 'tuginoma',
    slot: 'GAME 01',
    title: 'ツギノマ',
    subtitle: 'TuginoMA',
    version: 'v1.0.0',
    isBeta: false,
    url: 'https://uruucreater.github.io/TuginoMA/',
    image: './assets/tuginoma.jpg',
    imageAlt: 'ツギノマ（TuginoMA）タイトルビジュアル',
    platform: 'PC / MOBILE',
    accentColor: '#e2be72',
    genres: ['和モダン・ジグソーパズル'],
    summary:
      '墨色と金継ぎの静かな空間で、お気に入りの画像を最大225ピースのジグソーパズルにして遊べる和モダンパズル。90°回転モードや枠強調、Web Audio 生成のBGM・効果音、レベル＆実績機能を備え、完成時には金継ぎフラッシュが作品を彩る。'
  },
  {
    id: 'clozet-maiden',
    slot: 'GAME 02',
    title: 'CLOZET MAIDEN',
    subtitle: 'クロゼット・メイデン',
    version: 'β版v0.3.0',
    isBeta: true,
    url: 'https://uruucreater.github.io/CLOZETMAIDEN/',
    image: './assets/clozetmaiden.jpg',
    imageAlt: 'CLOZET MAIDEN タイトルビジュアル',
    platform: 'PC / MOBILE',
    accentColor: '#ff5d9e',
    genres: ['2Dローグライク・サバイバー', 'ハクスラ＆着せ替え'],
    summary:
      '可愛らしいドット絵キャラクターを操作し、迫りくる敵を自動攻撃と属性魔法で蹴散らしながら装備を集めるハクスラ・サバイバーアクション。全22シリーズ・213パターンの衣装で着せ替えや重ね着を楽しみつつ、強化とビルド構築でステージ攻略を目指そう。'
  }
];
