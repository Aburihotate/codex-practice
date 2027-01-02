/** ブリストル便形状スケールの1〜7 */
export type ShapeId = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type ColorId = 'ochre' | 'brown' | 'dark' | 'green' | 'black' | 'red' | 'pale';
export type Amount = 1 | 2 | 3;
export type FlagId = 'strain' | 'residual' | 'pain' | 'blood' | 'medicine';

export type Entry = {
  id: string;
  /** 排便の時刻(epoch ms) */
  at: number;
  shape: ShapeId;
  color?: ColorId;
  amount?: Amount;
  flags: FlagId[];
  note?: string;
};

export const SHAPES: { id: ShapeId; name: string; desc: string }[] = [
  { id: 1, name: 'コロコロ', desc: 'かたくて、ばらばらの粒' },
  { id: 2, name: 'ゴツゴツ', desc: '粒がくっついた、かたいかたまり' },
  { id: 3, name: 'ひび割れ', desc: '表面にひびがある' },
  { id: 4, name: 'なめらか', desc: '表面がなめらかで、やわらかい' },
  { id: 5, name: 'やわらか', desc: 'ふちのはっきりした、やわらかい小片' },
  { id: 6, name: 'どろどろ', desc: 'ふちがくずれた、泥のような状態' },
  { id: 7, name: '水のよう', desc: '固まりのない、液体の状態' },
];
export const shapeOf = (id: ShapeId) => SHAPES[id - 1]!;

export const COLORS: { id: ColorId; name: string; hex: string }[] = [
  { id: 'ochre', name: '黄土色', hex: '#C48A34' },
  { id: 'brown', name: '茶色', hex: '#8E5A2C' },
  { id: 'dark', name: 'こげ茶', hex: '#54331C' },
  { id: 'green', name: '緑っぽい', hex: '#6B7434' },
  { id: 'black', name: '黒い', hex: '#26211F' },
  { id: 'red', name: '赤い', hex: '#A3322A' },
  { id: 'pale', name: '白っぽい', hex: '#DCD0B8' },
];
export const colorOf = (id?: ColorId) => COLORS.find((c) => c.id === id);

export const AMOUNTS: { id: Amount; name: string }[] = [
  { id: 1, name: '少なめ' },
  { id: 2, name: 'ふつう' },
  { id: 3, name: '多め' },
];

export const FLAGS: { id: FlagId; name: string }[] = [
  { id: 'strain', name: '強くいきんだ' },
  { id: 'residual', name: '残っている感じ' },
  { id: 'pain', name: 'おなかの痛み' },
  { id: 'blood', name: '血がついた' },
  { id: 'medicine', name: '薬を使った' },
];
