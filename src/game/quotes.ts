export interface SoldierQuote {
  id: string;
  text: string;
  style: string;
}

export const SOLDIER_QUOTES: SoldierQuote[] = [
  {
    id: 'almost_done',
    text: 'زۆری نەماوە!',
    style: 'Determined, gravelly mature adult male soldier catching his breath, hopeful yet tense',
  },
  {
    id: 'come_forward',
    text: 'وەرنە پێێش!',
    style: 'Fierce, defiant mature adult male soldier shouting a challenge in combat',
  },
  {
    id: 'kill_all',
    text: 'هەموتان دەکوژم!',
    style: 'Angry, intense mature adult male soldier roaring with combat resolve',
  },
  {
    id: 'son_of_dog',
    text: 'هەی کوڕی سەگ!',
    style: 'Rough, furious mature adult male soldier snarling in battle',
  },
  {
    id: 'disgusting',
    text: 'قێزەوەنن!',
    style: 'Gritty, disgusted mature adult male soldier reacting to monsters',
  },
  {
    id: 'tired_endless',
    text: 'هیلاک بووم، تەواو نابن!',
    style: 'Exhausted, breathless mature adult male soldier weary from fighting',
  },
  {
    id: 'until_when',
    text: 'ئەمە تاکەی؟',
    style: 'Weary, frustrated mature adult male soldier questioning under pressure',
  },
  {
    id: 'so_scary',
    text: 'زۆر ترسناکە!',
    style: 'Tense, shaken mature adult male soldier speaking in a dark terrifying night',
  },
  {
    id: 'cant_bear',
    text: 'ئیتر بەرگە ناگرم!',
    style: 'Strained, desperate mature adult male soldier on the edge of endurance',
  },
  {
    id: 'wont_let_reach',
    text: 'نایەڵم بگەنە باڵەخانەکە!',
    style: 'Firm, commanding mature adult male soldier vowing to hold the line',
  },
  {
    id: 'wave_cleared',
    text: 'ئەم شەپۆلەش تێپەڕی!',
    style: 'Relieved yet alert mature adult male soldier after surviving a wave',
  },
  {
    id: 'cursed_night',
    text: 'شەوێکی نەفرەتییە!',
    style: 'Low, grim mature adult male soldier muttering in the dark night',
  },
  {
    id: 'still_standing',
    text: 'هێشتا لەسەر پێم ماوم!',
    style: 'Proud, tough mature adult male soldier refusing to fall',
  },
  {
    id: 'bring_it',
    text: 'تا دوا فیشەک شەڕ دەکەم!',
    style: 'Resolute, brave mature adult male soldier speaking with deep conviction',
  },
  {
    id: 'alone_unbroken',
    text: 'تەنهام، بەڵام ناشکێم!',
    style: 'Steadfast, emotional mature adult male soldier standing strong alone',
  },
  {
    id: 'watch_out',
    text: 'دەست و مەچەکم شل نابێت!',
    style: 'Confident, battle-hardened mature adult male soldier bracing for more',
  },
];

const QUOTE_MAP = new Map(SOLDIER_QUOTES.map((q) => [q.id, q]));

export function getSoldierQuoteById(id: string): SoldierQuote | undefined {
  return QUOTE_MAP.get(id);
}

export function pickRandomQuote(excludeId?: string): SoldierQuote {
  const pool =
    excludeId && SOLDIER_QUOTES.length > 1
      ? SOLDIER_QUOTES.filter((q) => q.id !== excludeId)
      : SOLDIER_QUOTES;
  return pool[Math.floor(Math.random() * pool.length)];
}
