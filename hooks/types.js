// The Pokédex keys of each type but normal and fairy, in national order, as the games
// type them today. A mon of two types is in both lists. The plate a foe drops is read
// from here.
export const TYPE_MONS = {
  bug: [
    'caterpie', 'metapod', 'butterfree', 'weedle', 'kakuna', 'beedrill', 'paras', 'parasect', 'venonat', 'venomoth', 'scyther', 'pinsir',
    'ledyba', 'ledian', 'spinarak', 'ariados', 'yanma', 'pineco', 'forretress', 'scizor', 'shuckle', 'heracross_female', 'wurmple', 'silcoon',
    'beautifly', 'cascoon', 'dustox', 'surskit', 'masquerain', 'nincada', 'ninjask', 'shedinja', 'volbeat', 'illumise', 'anorith', 'armaldo',
    'kricketot', 'kricketune', 'burmy_plant', 'wormadam_plant', 'mothim', 'combee_female', 'vespiquen', 'skorupi', 'yanmega', 'leavanny',
    'scolipede', 'crustle', 'karrablast', 'galvantula', 'shelmet', 'durant',
  ],
  dark: [
    'umbreon', 'murkrow', 'sneasel', 'houndour', 'houndoom', 'tyranitar', 'poochyena', 'mightyena', 'nuzleaf', 'shiftry', 'sableye', 'carvanha',
    'sharpedo', 'cacturne', 'crawdaunt', 'absol', 'honchkrow', 'stunky', 'skuntank', 'spiritomb', 'drapion', 'weavile', 'darkrai', 'liepard',
    'krokorok', 'krookodile', 'scraggy', 'zorua', 'pawniard', 'mandibuzz',
  ],
  dragon: [
    'dratini', 'dragonair', 'dragonite', 'kingdra', 'vibrava', 'flygon', 'altaria', 'bagon', 'shelgon', 'salamence', 'latias', 'latios',
    'rayquaza', 'gible', 'gabite', 'garchomp', 'dialga', 'palkia', 'giratina', 'axew', 'druddigon',
  ],
  electric: [
    'pikachu', 'raichu', 'magnemite', 'magneton', 'voltorb', 'electrode', 'electabuzz', 'jolteon', 'zapdos', 'chinchou', 'lanturn', 'pichu',
    'mareep', 'flaaffy', 'ampharos', 'elekid', 'raikou', 'electrike', 'manectric', 'plusle', 'minun', 'shinx', 'luxio', 'luxray', 'pachirisu',
    'magnezone', 'electivire', 'rotom', 'zebstrika', 'emolga', 'galvantula', 'stunfisk',
  ],
  fighting: [
    'mankey', 'primeape', 'poliwrath', 'machop', 'machoke', 'machamp', 'hitmonlee', 'hitmonchan', 'heracross_female', 'tyrogue', 'hitmontop',
    'combusken', 'blaziken', 'breloom', 'makuhita', 'hariyama', 'meditite', 'medicham', 'monferno', 'infernape', 'riolu', 'lucario', 'croagunk',
    'toxicroak', 'gallade', 'gurdurr', 'throh', 'sawk', 'scraggy', 'mienfoo', 'cobalion', 'terrakion', 'virizion', 'keldeo',
  ],
  fire: [
    'charmander', 'charmeleon', 'charizard', 'vulpix', 'ninetales', 'growlithe', 'arcanine', 'ponyta', 'rapidash', 'magmar', 'flareon',
    'moltres', 'cyndaquil', 'quilava', 'typhlosion', 'slugma', 'magcargo', 'houndour', 'houndoom', 'magby', 'entei', 'hooh', 'torchic',
    'combusken', 'blaziken', 'numel', 'camerupt', 'torkoal', 'chimchar', 'monferno', 'infernape', 'magmortar', 'heatran', 'victini', 'pansear',
    'litwick', 'heatmor',
  ],
  flying: [
    'charizard', 'butterfree', 'pidgey', 'pidgeotto', 'pidgeot', 'spearow', 'fearow', 'zubat', 'golbat', 'farfetchd', 'doduo', 'dodrio',
    'scyther', 'gyarados', 'aerodactyl', 'articuno', 'zapdos', 'moltres', 'dragonite', 'hoothoot', 'noctowl', 'ledyba', 'ledian', 'crobat',
    'togetic', 'natu', 'xatu', 'hoppip', 'skiploom', 'jumpluff', 'yanma', 'murkrow', 'gligar', 'delibird', 'mantine', 'skarmory', 'lugia',
    'hooh', 'beautifly', 'taillow', 'swellow', 'wingull', 'pelipper', 'masquerain', 'ninjask', 'swablu', 'altaria', 'tropius', 'salamence',
    'rayquaza', 'starly', 'staravia', 'staraptor', 'mothim', 'combee_female', 'vespiquen', 'drifloon', 'drifblim', 'honchkrow', 'chatot',
    'mantyke', 'togekiss', 'yanmega', 'gliscor', 'pidove', 'woobat', 'sigilyph', 'ducklett', 'emolga', 'braviary', 'mandibuzz',
  ],
  ghost: [
    'gastly', 'haunter', 'gengar', 'misdreavus', 'shedinja', 'sableye', 'shuppet', 'banette', 'duskull', 'dusclops', 'drifloon', 'drifblim',
    'mismagius', 'spiritomb', 'dusknoir', 'froslass', 'rotom', 'giratina', 'litwick', 'golett',
  ],
  grass: [
    'bulbasaur', 'ivysaur', 'venusaur', 'oddish', 'gloom', 'vileplume', 'paras', 'parasect', 'bellsprout', 'weepinbell', 'victreebel',
    'exeggcute', 'exeggutor', 'tangela', 'chikorita', 'bayleef', 'meganium', 'bellossom', 'hoppip', 'skiploom', 'jumpluff', 'sunkern',
    'sunflora', 'celebi', 'treecko', 'grovyle', 'sceptile', 'lotad', 'lombre', 'ludicolo', 'seedot', 'nuzleaf', 'shiftry', 'shroomish',
    'breloom', 'roselia', 'cacnea', 'cacturne', 'lileep', 'cradily', 'tropius', 'turtwig', 'grotle', 'torterra', 'budew', 'roserade',
    'wormadam_plant', 'cherubi', 'cherrim', 'carnivine', 'snover', 'abomasnow', 'tangrowth', 'leafeon', 'shaymin', 'pansage', 'leavanny',
    'cottonee', 'petilil', 'maractus', 'deerling_autumn', 'virizion',
  ],
  ground: [
    'sandshrew', 'sandslash', 'nidoqueen', 'nidoking', 'diglett', 'dugtrio', 'geodude', 'graveler', 'golem', 'onix', 'cubone', 'marowak',
    'rhyhorn', 'rhydon', 'wooper', 'quagsire', 'gligar', 'steelix', 'swinub', 'piloswine', 'phanpy', 'donphan', 'larvitar', 'pupitar',
    'marshtomp', 'swampert', 'nincada', 'numel', 'camerupt', 'trapinch', 'vibrava', 'flygon', 'barboach', 'whiscash', 'baltoy', 'claydol',
    'groudon', 'torterra', 'gastrodon_east', 'gible', 'gabite', 'garchomp', 'hippopotas_female', 'hippowdon_female', 'rhyperior', 'gliscor',
    'mamoswine', 'drilbur', 'krokorok', 'krookodile', 'stunfisk', 'golett',
  ],
  ice: [
    'dewgong', 'cloyster', 'jynx', 'lapras', 'articuno', 'sneasel', 'swinub', 'piloswine', 'delibird', 'smoochum', 'snorunt', 'glalie',
    'spheal', 'sealeo', 'walrein', 'regice', 'snover', 'abomasnow', 'weavile', 'glaceon', 'mamoswine', 'froslass', 'vanillish', 'cubchoo',
  ],
  poison: [
    'bulbasaur', 'ivysaur', 'venusaur', 'weedle', 'kakuna', 'beedrill', 'ekans', 'arbok', 'nidoran_female', 'nidorina', 'nidoqueen',
    'nidoran_male', 'nidorino', 'nidoking', 'zubat', 'golbat', 'oddish', 'gloom', 'vileplume', 'venonat', 'venomoth', 'bellsprout',
    'weepinbell', 'victreebel', 'tentacool', 'tentacruel', 'grimer', 'muk', 'gastly', 'haunter', 'gengar', 'koffing', 'weezing', 'spinarak',
    'ariados', 'crobat', 'qwilfish', 'dustox', 'roselia', 'gulpin', 'swalot', 'seviper', 'budew', 'roserade', 'stunky', 'skuntank', 'skorupi',
    'drapion', 'croagunk', 'toxicroak', 'scolipede', 'garbodor',
  ],
  psychic: [
    'abra', 'kadabra', 'alakazam', 'slowpoke', 'slowbro', 'drowzee', 'hypno', 'exeggcute', 'exeggutor', 'starmie', 'mrmime', 'jynx', 'mewtwo',
    'mew', 'natu', 'xatu', 'espeon', 'slowking', 'unown_a', 'wobbuffet_female', 'girafarig', 'smoochum', 'lugia', 'celebi', 'ralts', 'kirlia',
    'gardevoir', 'meditite', 'medicham', 'spoink', 'grumpig', 'lunatone', 'solrock', 'baltoy', 'claydol', 'chimecho', 'wynaut', 'beldum',
    'metang', 'metagross', 'latias', 'latios', 'jirachi', 'deoxys', 'chingling', 'bronzor', 'bronzong', 'mimejr', 'gallade', 'uxie', 'mesprit',
    'azelf', 'cresselia', 'victini', 'munna', 'musharna', 'woobat', 'sigilyph', 'gothorita', 'duosion', 'elgyem', 'meloetta',
  ],
  rock: [
    'geodude', 'graveler', 'golem', 'onix', 'rhyhorn', 'rhydon', 'omanyte', 'omastar', 'kabuto', 'kabutops', 'aerodactyl', 'sudowoodo',
    'shuckle', 'magcargo', 'corsola', 'larvitar', 'pupitar', 'tyranitar', 'nosepass', 'aron', 'lairon', 'aggron', 'lunatone', 'solrock',
    'lileep', 'cradily', 'anorith', 'armaldo', 'relicanth', 'regirock', 'cranidos', 'rampardos', 'shieldon', 'bastiodon', 'bonsly', 'rhyperior',
    'probopass', 'boldore', 'crustle', 'tirtouga', 'terrakion',
  ],
  steel: [
    'magnemite', 'magneton', 'forretress', 'steelix', 'scizor', 'skarmory', 'mawile', 'aron', 'lairon', 'aggron', 'beldum', 'metang',
    'metagross', 'registeel', 'jirachi', 'empoleon', 'shieldon', 'bastiodon', 'bronzor', 'bronzong', 'lucario', 'magnezone', 'probopass',
    'dialga', 'heatran', 'klang', 'pawniard', 'durant', 'cobalion',
  ],
  water: [
    'squirtle', 'wartortle', 'blastoise', 'psyduck', 'golduck', 'poliwag', 'poliwhirl', 'poliwrath', 'tentacool', 'tentacruel', 'slowpoke',
    'slowbro', 'seel', 'dewgong', 'shellder', 'cloyster', 'krabby', 'kingler', 'horsea', 'seadra', 'goldeen', 'seaking', 'staryu', 'starmie',
    'magikarp', 'gyarados', 'lapras', 'vaporeon', 'omanyte', 'omastar', 'kabuto', 'kabutops', 'totodile', 'croconaw', 'feraligatr', 'chinchou',
    'lanturn', 'marill', 'azumarill', 'politoed', 'wooper', 'quagsire', 'slowking', 'qwilfish', 'corsola', 'remoraid', 'octillery', 'mantine',
    'kingdra', 'suicune', 'mudkip', 'marshtomp', 'swampert', 'lotad', 'lombre', 'ludicolo', 'wingull', 'pelipper', 'surskit', 'carvanha',
    'sharpedo', 'wailmer', 'wailord', 'barboach', 'whiscash', 'corphish', 'crawdaunt', 'feebas', 'milotic', 'spheal', 'sealeo', 'walrein',
    'clamperl', 'huntail', 'gorebyss', 'relicanth', 'luvdisc', 'kyogre', 'piplup', 'prinplup', 'empoleon', 'bibarel', 'buizel', 'floatzel',
    'shellos_east', 'gastrodon_east', 'finneon', 'lumineon', 'mantyke', 'palkia', 'phione', 'manaphy', 'panpour', 'tympole',
    'basculin_blue_striped', 'tirtouga', 'ducklett', 'alomomola', 'keldeo',
  ],
}
