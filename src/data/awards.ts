/**
 * The Game Awards nominees, one entry per year. Filled from the official
 * announcement (cross-checked with Wikipedia and Game Informer).
 * To add a year: copy a block, keep ids stable (picks and votes point at them).
 */

export interface AwardNominee {
  id: string
  title: string
  /** Studio / publisher, or the game for people categories. */
  by?: string
  /** Game used to find a cover when `title` is a person or a show. */
  coverQuery?: string
}

export interface AwardCategory {
  id: string
  name: string
  nominees: AwardNominee[]
}

export interface AwardsYear {
  year: number
  /** Ceremony date (YYYY-MM-DD). */
  date: string
  categories: AwardCategory[]
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** `['Title', 'By']` pairs → nominees with ids from the title. */
const list = (...items: [string, string?, string?][]): AwardNominee[] =>
  items.map(([title, by, coverQuery]) => ({ id: slug(title), title, by, coverQuery }))

const cat = (name: string, nominees: AwardNominee[]): AwardCategory => ({ id: slug(name), name, nominees })

const G = {
  bond: ['007 First Light', 'IO Interactive'],
  control: ['Control Resonant', 'Remedy Entertainment'],
  gta: ['Grand Theft Auto VI', 'Rockstar Games'],
  phantom: ['Phantom Blade Zero', 'S-Game'],
  re: ['Resident Evil Requiem', 'Capcom'],
  zelda: ['The Legend of Zelda: Ocarina of Time', 'Nintendo'],
  pragmata: ['Pragmata', 'Capcom'],
  dawnwalker: ['The Blood of Dawnwalker', 'Rebel Wolves / Bandai Namco'],
  ace: ['Ace Combat 8: Wings of Theve', 'Bandai Namco Aces'],
  mixtape: ['Mixtape', 'Beethoven & Dinosaur / Annapurna'],
  racer: ['Star Wars: Galactic Racer', 'Fuse Games / Secret Mode'],
  bigwalk: ['Big Walk', 'House House / Panic'],
  cairn: ['Cairn', 'The Game Bakers'],
  mewgenics: ['Mewgenics', 'Edmund McMillen, Tyler Glaiel'],
  orbitals: ['Orbitals', 'Shapefarm / Kepler Interactive'],
  noman: ["No Man's Sky", 'Hello Games'],
  witcher3: ['The Witcher 3: Wild Hunt', 'CD Projekt Red'],
  gears: ['Gears of War: E-Day', 'The Coalition / Xbox'],
  saros: ['Saros', 'Housemarque / Sony'],
  pokopia: ['Pokémon Pokopia', 'Game Freak, Omega Force / Nintendo'],
  sports: ['Nintendo Switch Sports Resort', 'Nintendo'],
  forza: ['Forza Horizon 6', 'Playground Games / Xbox'],
  wolverine: ["Marvel's Wolverine", 'Insomniac Games / Sony'],
} satisfies Record<string, [string, string]>

const AWARDS_2026: AwardsYear = {
  year: 2026,
  date: '2026-12-10',
  categories: [
    cat('Game of the Year', list(G.bond, G.control, G.gta, G.phantom, G.re, G.zelda)),
    cat('Best Game Direction', list(G.control, G.gta, G.pragmata, G.phantom, G.re)),
    cat('Best Narrative', list(G.bond, G.control, G.gta, G.re, G.dawnwalker)),
    cat('Best Art Direction', list(G.control, G.gta, ['Mouse: P.I. for Hire', 'Fumi Games / PlaySide'], G.phantom, G.zelda)),
    cat('Best Score and Music', list(G.ace, G.gta, G.mixtape, G.phantom, G.zelda)),
    cat('Best Audio Design', list(G.ace, G.control, G.gta, G.re, G.racer)),
    cat(
      'Best Performance',
      list(
        ["Angela Sant'Albano", 'Grace Ashcroft · Resident Evil Requiem', 'Resident Evil Requiem'],
        ['Liam McIntyre', "Wolverine · Marvel's Wolverine", "Marvel's Wolverine"],
        ['Manni L. Perez', 'Lucia Caminos · Grand Theft Auto VI', 'Grand Theft Auto VI'],
        ['Patrick Gibson', 'James Bond · 007 First Light', '007 First Light'],
        ['Rahul Kohli', 'Arjun Devraj · Saros', 'Saros'],
      ),
    ),
    cat(
      'Games for Impact',
      list(
        G.bigwalk,
        G.cairn,
        ['Forever Ago', 'Third Shift / Annapurna'],
        ['Life Is Strange: Reunion', 'Deck Nine / Square Enix'],
        ["lily's world XD", 'SonderingEmily / Kwalee'],
        G.mixtape,
      ),
    ),
    cat('Best Independent Game', list(G.bigwalk, G.cairn, ['Denshattack', 'Undercoders / Fireshine'], G.mewgenics, ['Mina the Hollower', 'Yacht Club Games'])),
    cat(
      'Best Debut Indie Game',
      list(
        ['Dressmaker', 'Cozy Lives / Free Lives'],
        ['Esoteric Ebb', 'Christoffer Bodegård / Raw Fury'],
        G.orbitals,
        ['Replaced', 'Sad Cat Studios / Thunderful'],
        ['Silver Pines', 'Wych Elm / Team17'],
      ),
    ),
    cat(
      'Best Community Support',
      list(['Crimson Desert', 'Pearl Abyss'], ['Helldivers II', 'Arrowhead / Sony'], G.noman, ['Warframe', 'Digital Extremes'], G.witcher3),
    ),
    cat('Best Ongoing Game', list(['ARC Raiders', 'Embark Studios'], ['Final Fantasy XIV', 'Square Enix'], ['Fortnite', 'Epic Games'], G.noman, G.witcher3)),
    cat(
      'Best Mobile Game',
      list(
        ['Arknights: Endfield', 'Hypergryph / Gryphline'],
        ['Monster Hunter Outlanders', 'TiMi Studio / Level Infinite'],
        ['Neverness to Everness', 'Hotta Studio / Perfect World'],
        ['Pokémon Champions', 'The Pokémon Works'],
        ['Where Winds Meet', 'Everstone Studio / NetEase'],
      ),
    ),
    cat(
      'Best VR/AR Game',
      list(
        ['Forefront', 'Triangle Factory'],
        ['Into the Radius 2', 'CM Immersive'],
        ['Little Nightmares VR: Altered Echoes', 'Iconik / Bandai Namco'],
        ['Teenage Mutant Ninja Turtles: Empire City', 'Cortopia / Beyond Frames'],
        ['Thief VR: Legacy of Shadow', 'Maze Theory / Vertigo Games'],
      ),
    ),
    cat('Best Action Game', list(G.ace, G.gears, ['Onimusha: Way of the Sword', 'Capcom'], G.phantom, G.saros)),
    cat('Best Action/Adventure Game', list(G.bond, G.control, G.gta, G.zelda, G.pragmata, G.re)),
    cat(
      'Best Role-Playing Game',
      list(
        G.dawnwalker,
        ['Final Fantasy Resonance', 'Lancarse / Square Enix'],
        ["Fire Emblem: Fortune's Weave", 'Intelligent Systems / Nintendo'],
        ['Monster Hunter Stories 3: Twisted Reflection', 'Capcom'],
        ['Trails in the Sky 2nd Chapter', 'Nihon Falcom'],
      ),
    ),
    cat(
      'Best Fighting Game',
      list(
        ['2XKO', 'Riot Games'],
        ['Avatar Legends: The Fighting Game', 'Gameplay Group / Paramount'],
        ['Invincible VS', 'Quarter Up / Skybound'],
        ['Marvel Tōkon: Fighting Souls', 'Arc System Works / Sony'],
        ["My Hero Academia: All's Justice", 'Byking / Bandai Namco'],
      ),
    ),
    cat(
      'Best Family Game',
      list(
        G.bigwalk,
        ['Lego Batman: Legacy of the Dark Knight', 'TT Games / WB Games'],
        G.sports,
        G.pokopia,
        ['Yoshi and the Mysterious Book', 'Good-Feel / Nintendo'],
      ),
    ),
    cat(
      'Best Sim/Strategy Game',
      list(G.mewgenics, ['Planet Zoo 2', 'Frontier Developments'], G.pokopia, ['Slay the Spire II', 'Mega Crit'], ['Star Wars Zero Company', 'Bit Reactor / EA']),
    ),
    cat(
      'Best Sports/Racing Game',
      list(['EA Sports FC 27', 'EA Vancouver / EA'], G.forza, G.sports, ['Screamer', 'Milestone'], G.racer),
    ),
    cat(
      'Best Multiplayer Game',
      list(
        G.bigwalk,
        ['Call of Duty: Modern Warfare 4', 'Infinity Ward / Activision'],
        G.gears,
        ['Marathon', 'Bungie'],
        ['Meccha Chameleon'],
        G.orbitals,
      ),
    ),
    cat(
      'Innovation in Accessibility',
      list(['Assassin’s Creed Black Flag Resynced', 'Ubisoft'], G.forza, G.gears, G.wolverine, ['Rhythm Heaven Groove', 'Nintendo']),
    ),
    cat(
      'Best Adaptation',
      list(
        ['Cyberpunk: Edgerunners 2', 'Série · Trigger / Netflix', 'Cyberpunk 2077'],
        ['Fallout (2ª temporada)', 'Série · Amazon MGM', 'Fallout 4'],
        ['Mortal Kombat II', 'Filme · Warner Bros.', 'Mortal Kombat 1'],
        ['Resident Evil', 'Filme · Columbia Pictures', 'Resident Evil 4'],
        ['The Super Mario Galaxy Movie', 'Filme · Illumination / Universal', 'Super Mario Galaxy'],
      ),
    ),
    cat(
      'Most Anticipated Game',
      list(
        ['Fable', 'Playground Games / Xbox'],
        ['Final Fantasy VII Revelation', 'Square Enix'],
        ['God of War Laufey', 'Santa Monica Studio / Sony'],
        ['Resident Evil Veronica', 'Capcom'],
        ['The Witcher IV', 'CD Projekt Red'],
      ),
    ),
    cat(
      'Best Esports Game',
      list(['Counter-Strike 2', 'Valve'], ['Dota 2', 'Valve'], ['League of Legends', 'Riot Games'], ['Mobile Legends: Bang Bang', 'Moonton'], ['Valorant', 'Riot Games']),
    ),
  ],
}

/** Category names in Portuguese, for the page (the official name stays as a subtitle). */
export const CATEGORY_PT: Record<string, string> = {
  'game-of-the-year': 'Jogo do Ano',
  'best-game-direction': 'Melhor Direção',
  'best-narrative': 'Melhor Narrativa',
  'best-art-direction': 'Melhor Direção de Arte',
  'best-score-and-music': 'Melhor Trilha Sonora',
  'best-audio-design': 'Melhor Design de Áudio',
  'best-performance': 'Melhor Atuação',
  'games-for-impact': 'Jogos de Impacto',
  'best-independent-game': 'Melhor Jogo Independente',
  'best-debut-indie-game': 'Melhor Estreia Indie',
  'best-community-support': 'Melhor Suporte à Comunidade',
  'best-ongoing-game': 'Melhor Jogo Contínuo',
  'best-mobile-game': 'Melhor Jogo Mobile',
  'best-vr-ar-game': 'Melhor Jogo de VR/AR',
  'best-action-game': 'Melhor Jogo de Ação',
  'best-action-adventure-game': 'Melhor Ação/Aventura',
  'best-role-playing-game': 'Melhor RPG',
  'best-fighting-game': 'Melhor Jogo de Luta',
  'best-family-game': 'Melhor Jogo para a Família',
  'best-sim-strategy-game': 'Melhor Simulação/Estratégia',
  'best-sports-racing-game': 'Melhor Esporte/Corrida',
  'best-multiplayer-game': 'Melhor Multiplayer',
  'innovation-in-accessibility': 'Inovação em Acessibilidade',
  'best-adaptation': 'Melhor Adaptação',
  'most-anticipated-game': 'Mais Aguardado',
  'best-esports-game': 'Melhor Jogo de Esports',
}

export const AWARDS: Record<number, AwardsYear> = { 2026: AWARDS_2026 }

export const AWARD_YEARS = Object.keys(AWARDS)
  .map(Number)
  .sort((a, b) => b - a)
