/* Bed Designer plant library: zone 7b, NC Piedmont.
   Edit this file to add or adjust plants and styles; the engine reads it as is.

   Fields
   id   unique key
   n    common name and cultivar          b   botanical name
   t    shrub | perennial | grass | fern | ground | tree | columnar
   h    mature height [low, high] ft      w   mature width [low, high] ft
   s    direct sun hours [minimum, ideal, most it tolerates in afternoon sun]
   ev   1 evergreen                       nat 1 native to the Southeast
   dr   1 usually deer resistant          mt  care level 1 low, 2 medium, 3 high
   so   soils: c clay, l loam, s sandy    mo  moisture: d dry, m average, w wet
   bm   bloom months (1-12)               bc  main bloom color
   col  marker color                      tg  style tags
   nt   short note
   Sizes and sun hours are typical values from nursery and NC State Extension
   descriptions; treat them as guides. */

const PLANTS = [
// ---------- shrubs, large (back row) ----------
{id:'hyd-limelight',n:"Panicle hydrangea 'Limelight'",b:'Hydrangea paniculata',t:'shrub',h:[6,8],w:[6,8],s:[4,6,12],ev:0,nat:0,dr:0,mt:1,so:'cls',mo:'m',bm:[7,8,9],bc:'white',col:'#C9DE8F',tg:['cottage','lowmaint'],nt:'Blooms on new wood; prune late winter.'},
{id:'hyd-littlelime',n:"Panicle hydrangea 'Little Lime'",b:'Hydrangea paniculata',t:'shrub',h:[3,5],w:[3,5],s:[4,6,12],ev:0,nat:0,dr:0,mt:1,so:'cls',mo:'m',bm:[7,8,9],bc:'white',col:'#D3E6A0',tg:['cottage','lowmaint','modern'],nt:'Compact Limelight for smaller beds.'},
{id:'hyd-bobo',n:"Panicle hydrangea 'Bobo'",b:'Hydrangea paniculata',t:'shrub',h:[2.5,3],w:[3,4],s:[4,6,12],ev:0,nat:0,dr:0,mt:1,so:'cls',mo:'m',bm:[7,8,9],bc:'white',col:'#E4EFC2',tg:['cottage'],nt:'Dwarf; heavy white blooms.'},
{id:'hyd-endless',n:"Bigleaf hydrangea 'Endless Summer'",b:'Hydrangea macrophylla',t:'shrub',h:[3,5],w:[3,5],s:[2,4,5],ev:0,nat:0,dr:0,mt:2,so:'cl',mo:'m',bm:[6,7,8,9],bc:'blue',col:'#7FA3D8',tg:['cottage'],nt:'Wants morning sun and afternoon shade; needs water in drought.'},
{id:'hyd-oakleaf',n:"Oakleaf hydrangea 'Ruby Slippers'",b:'Hydrangea quercifolia',t:'shrub',h:[3.5,4],w:[5,5],s:[2,4,8],ev:0,nat:1,dr:0,mt:1,so:'cls',mo:'dm',bm:[5,6],bc:'white',col:'#B8C99A',tg:['native','woodland','pollinator'],nt:'Red fall color, peeling bark; needs good drainage.'},
{id:'hyd-incrediball',n:"Smooth hydrangea 'Incrediball'",b:'Hydrangea arborescens',t:'shrub',h:[4,5],w:[4,5],s:[3,4,8],ev:0,nat:1,dr:0,mt:1,so:'cls',mo:'mw',bm:[6,7],bc:'white',col:'#DCE8B8',tg:['native','woodland','cottage'],nt:'Native species selection; cut back in late winter.'},
{id:'dist-coppertone',n:"Distylium 'Coppertone'",b:'Distylium hybrid',t:'shrub',h:[4,5],w:[4,5],s:[2,4,12],ev:1,nat:0,dr:1,mt:1,so:'cls',mo:'dmw',bm:[2,3],bc:'red',col:'#5D7A4E',tg:['modern','lowmaint'],nt:'Copper new growth; tough in clay and heat.'},
{id:'dist-emerald',n:"Distylium 'Emerald Heights'",b:'Distylium hybrid',t:'shrub',h:[5,6],w:[4,5],s:[2,4,12],ev:1,nat:0,dr:1,mt:1,so:'cls',mo:'dmw',bm:[2,3],bc:'red',col:'#3F6B45',tg:['modern','lowmaint'],nt:'Upright; good boxwood or holly substitute.'},
{id:'illicium',n:'Florida anise',b:'Illicium floridanum',t:'shrub',h:[6,8],w:[5,6],s:[0,1,5],ev:1,nat:1,dr:1,mt:1,so:'cl',mo:'mw',bm:[4,5],bc:'red',col:'#4E7352',tg:['woodland','native','lowmaint'],nt:'Aromatic leaves; likes moist shade.'},
{id:'camellia-shishi',n:"Sasanqua camellia 'Shishi Gashira'",b:'Camellia sasanqua',t:'shrub',h:[4,5],w:[5,6],s:[3,4,8],ev:1,nat:0,dr:1,mt:2,so:'cl',mo:'m',bm:[11,12,1],bc:'pink',col:'#C2557A',tg:['cottage','lowmaint'],nt:'Fall and winter bloom; afternoon shade helps.'},
{id:'inkberry-shamrock',n:"Inkberry 'Shamrock'",b:'Ilex glabra',t:'shrub',h:[3,5],w:[3,5],s:[3,6,12],ev:1,nat:1,dr:1,mt:1,so:'cls',mo:'mw',bm:[5],bc:'white',col:'#3E5E3A',tg:['native','modern','lowmaint'],nt:'Native boxwood alternative; handles wet spots.'},
{id:'loro-diamond',n:"Loropetalum 'Purple Diamond'",b:'Loropetalum chinense',t:'shrub',h:[4,5],w:[4,5],s:[3,4,12],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[3,4],bc:'pink',col:'#6B2F4A',tg:['modern','cottage','lowmaint'],nt:'Purple leaves hold color best with more sun.'},
{id:'boxwood-freedom',n:"Boxwood 'NewGen Freedom'",b:'Buxus hybrid',t:'shrub',h:[3.5,5],w:[3,4.5],s:[3,5,12],ev:1,nat:0,dr:1,mt:2,so:'cl',mo:'m',bm:[],bc:'',col:'#2F5A34',tg:['modern','lowmaint'],nt:'Bred for boxwood blight resistance.'},
{id:'gardenia-frostproof',n:"Gardenia 'Frostproof'",b:'Gardenia jasminoides',t:'shrub',h:[3,5],w:[2,4],s:[3,5,10],ev:1,nat:0,dr:1,mt:2,so:'cl',mo:'m',bm:[5,6],bc:'white',col:'#3D6142',tg:['cottage'],nt:'Fragrant; needs drainage and steady moisture.'},
{id:'fothergilla',n:"Fothergilla 'Mount Airy'",b:'Fothergilla',t:'shrub',h:[5,6],w:[5,6],s:[4,6,12],ev:0,nat:1,dr:1,mt:1,so:'cl',mo:'m',bm:[4],bc:'white',col:'#B0A64A',tg:['native','woodland','pollinator'],nt:'Bottlebrush flowers; orange-red fall color.'},
{id:'clethra',n:"Summersweet 'Hummingbird'",b:'Clethra alnifolia',t:'shrub',h:[3,4],w:[3,4],s:[2,4,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'mw',bm:[7,8],bc:'white',col:'#B7C98E',tg:['native','pollinator','woodland'],nt:'Fragrant summer bloom; bees love it.'},
{id:'pieris',n:"Japanese pieris 'Mountain Fire'",b:'Pieris japonica',t:'shrub',h:[4,6],w:[4,5],s:[2,4,6],ev:1,nat:0,dr:1,mt:2,so:'l',mo:'m',bm:[3],bc:'white',col:'#8C3B2E',tg:['woodland'],nt:'Red new growth; needs drainage, not heavy clay.'},
{id:'aucuba',n:"Aucuba 'Gold Dust'",b:'Aucuba japonica',t:'shrub',h:[4,6],w:[4,5],s:[0,1,4],ev:1,nat:0,dr:0,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#9DAF4C',tg:['woodland','lowmaint'],nt:'Brightens deep shade; leaves scorch in sun.'},
{id:'beautyberry',n:'American beautyberry',b:'Callicarpa americana',t:'shrub',h:[4,6],w:[4,6],s:[3,6,12],ev:0,nat:1,dr:0,mt:1,so:'cls',mo:'dm',bm:[6,7],bc:'pink',col:'#8E4FA8',tg:['native','pollinator','meadow'],nt:'Purple berries in fall feed birds.'},
{id:'plumyew-fast',n:"Plum yew 'Fastigiata'",b:'Cephalotaxus harringtonia',t:'columnar',h:[6,8],w:[3,4],s:[0,1,6],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#24472C',tg:['modern','woodland'],nt:'Upright yew look for shade; deer leave it.'},
{id:'skypencil',n:"Japanese holly 'Sky Pencil'",b:'Ilex crenata',t:'columnar',h:[5,7],w:[1,2],s:[3,6,10],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#2E5432',tg:['modern'],nt:'Narrow vertical accent.'},
{id:'lantana',n:"Lantana 'Miss Huff'",b:'Lantana camara',t:'shrub',h:[3,5],w:[4,6],s:[6,8,12],ev:0,nat:0,dr:1,mt:1,so:'cls',mo:'d',bm:[6,7,8,9,10],bc:'orange',col:'#E68A2E',tg:['pollinator','cottage'],nt:'Dies to the ground in winter, returns in May.'},
// ---------- shrubs, medium and dwarf ----------
{id:'dist-vintagejade',n:"Distylium 'Vintage Jade'",b:'Distylium hybrid',t:'shrub',h:[2,3],w:[4,5],s:[2,4,12],ev:1,nat:0,dr:1,mt:1,so:'cls',mo:'dmw',bm:[2,3],bc:'red',col:'#507A4C',tg:['modern','lowmaint'],nt:'Low spreading evergreen.'},
{id:'yaupon-bordeaux',n:"Dwarf yaupon 'Bordeaux'",b:'Ilex vomitoria',t:'shrub',h:[2,3],w:[3,4],s:[3,6,12],ev:1,nat:1,dr:1,mt:1,so:'cls',mo:'dmw',bm:[],bc:'',col:'#56684A',tg:['native','modern','lowmaint'],nt:'Native; burgundy winter tint; very tough.'},
{id:'boxwood-indep',n:"Boxwood 'NewGen Independence'",b:'Buxus hybrid',t:'shrub',h:[2,3],w:[2,3],s:[3,5,12],ev:1,nat:0,dr:1,mt:2,so:'cl',mo:'m',bm:[],bc:'',col:'#2F5A34',tg:['modern','lowmaint'],nt:'Blight resistant; neat low hedge.'},
{id:'abelia-radiance',n:"Abelia 'Radiance'",b:'Abelia × grandiflora',t:'shrub',h:[2,3],w:[3,4],s:[3,4,12],ev:0,nat:0,dr:1,mt:1,so:'cls',mo:'dm',bm:[6,7,8,9,10],bc:'white',col:'#B9C98C',tg:['cottage','pollinator','lowmaint'],nt:'White-edged leaves; long bloom.'},
{id:'abelia-kaleido',n:"Abelia 'Kaleidoscope'",b:'Abelia × grandiflora',t:'shrub',h:[2.5,3],w:[3,4],s:[4,6,12],ev:0,nat:0,dr:1,mt:1,so:'cls',mo:'dm',bm:[6,7,8,9],bc:'white',col:'#D8B848',tg:['cottage','pollinator','lowmaint'],nt:'Gold foliage turns orange in fall.'},
{id:'itea-henry',n:"Virginia sweetspire 'Little Henry'",b:'Itea virginica',t:'shrub',h:[2,3],w:[3,3],s:[2,4,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'mw',bm:[5,6],bc:'white',col:'#9C3D3A',tg:['native','pollinator','woodland'],nt:'Bright red fall color; takes wet soil.'},
{id:'viburnum-schiller',n:"Walter's viburnum 'Mrs. Schiller's Delight'",b:'Viburnum obovatum',t:'shrub',h:[3,4],w:[3,4],s:[3,6,12],ev:1,nat:1,dr:1,mt:1,so:'cls',mo:'mw',bm:[3,4],bc:'white',col:'#46663F',tg:['native','modern','lowmaint','pollinator'],nt:'Native evergreen; dense rounded form.'},
{id:'gardenia-kleim',n:"Gardenia 'Kleim's Hardy'",b:'Gardenia jasminoides',t:'shrub',h:[2,3],w:[3,4],s:[4,6,10],ev:1,nat:0,dr:1,mt:2,so:'cl',mo:'m',bm:[6,7],bc:'white',col:'#476B48',tg:['cottage'],nt:'Low hardy gardenia; fragrant single flowers.'},
{id:'plumyew-duke',n:"Plum yew 'Duke Gardens'",b:'Cephalotaxus harringtonia',t:'shrub',h:[2,3],w:[3,4],s:[0,1,6],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#2A4D30',tg:['woodland','modern','lowmaint'],nt:'Shade-loving evergreen mound.'},
{id:'azalea-encore',n:"Encore azalea 'Autumn Amethyst'",b:'Rhododendron',t:'shrub',h:[3,4],w:[3,4],s:[4,5,10],ev:1,nat:0,dr:0,mt:2,so:'l',mo:'m',bm:[4,9,10],bc:'purple',col:'#A64FA0',tg:['cottage'],nt:'Spring and fall bloom; needs drainage.'},
{id:'mahonia-soft',n:"Mahonia 'Soft Caress'",b:'Mahonia eurybracteata',t:'shrub',h:[3,4],w:[3,3],s:[1,3,5],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[10,11],bc:'yellow',col:'#6E8A3A',tg:['woodland','modern'],nt:'Soft, fine leaves; fall flowers.'},
{id:'ninebark-devil',n:"Ninebark 'Little Devil'",b:'Physocarpus opulifolius',t:'shrub',h:[3,4],w:[3,4],s:[5,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'dm',bm:[5,6],bc:'pink',col:'#5A2338',tg:['native','cottage','pollinator'],nt:'Dark purple leaves.'},
{id:'spirea-candy',n:"Spirea 'Double Play Candy Corn'",b:'Spiraea japonica',t:'shrub',h:[1.5,2],w:[2,2.5],s:[5,6,12],ev:0,nat:0,dr:1,mt:1,so:'cls',mo:'m',bm:[5,6],bc:'purple',col:'#D9822B',tg:['cottage'],nt:'Red to gold new growth.'},
{id:'rose-drift',n:"Groundcover rose 'Drift'",b:'Rosa',t:'shrub',h:[1.5,2],w:[2,3],s:[6,6,12],ev:0,nat:0,dr:0,mt:2,so:'cl',mo:'m',bm:[5,6,7,8,9,10],bc:'red',col:'#C8324A',tg:['cottage'],nt:'Long bloom; deer browse it.'},
{id:'loro-pixie',n:"Loropetalum 'Purple Pixie'",b:'Loropetalum chinense',t:'ground',h:[1,2],w:[4,5],s:[3,4,12],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[3,4],bc:'pink',col:'#7A3458',tg:['modern','lowmaint'],nt:'Weeping, spreads low over edges.'},
{id:'juniper-bluerug',n:"Creeping juniper 'Blue Rug'",b:'Juniperus horizontalis',t:'ground',h:[0.5,0.5],w:[6,8],s:[6,6,12],ev:1,nat:0,dr:1,mt:1,so:'cls',mo:'d',bm:[],bc:'',col:'#6F8F95',tg:['lowmaint','modern'],nt:'Flat silver-blue mat for hot dry edges.'},
// ---------- accents and small trees ----------
{id:'maple-crimson',n:"Japanese maple 'Crimson Queen'",b:'Acer palmatum dissectum',t:'tree',h:[8,10],w:[10,12],s:[3,4,7],ev:0,nat:0,dr:0,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#8E1F2E',tg:['woodland','modern','cottage'],nt:'Weeping laceleaf; shelter from hot afternoon sun.'},
{id:'redbud-rubyfalls',n:"Weeping redbud 'Ruby Falls'",b:'Cercis canadensis',t:'tree',h:[5,6],w:[4,5],s:[4,6,12],ev:0,nat:1,dr:0,mt:1,so:'cls',mo:'m',bm:[3,4],bc:'pink',col:'#7D2550',tg:['native','pollinator','cottage'],nt:'Native; purple leaves, spring flowers.'},
{id:'crape-tonto',n:"Crape myrtle 'Tonto'",b:'Lagerstroemia',t:'tree',h:[8,12],w:[6,8],s:[6,8,12],ev:0,nat:0,dr:1,mt:1,so:'cls',mo:'dm',bm:[7,8,9],bc:'pink',col:'#C2357A',tg:['cottage','lowmaint','meadow'],nt:'Semi-dwarf; mildew resistant.'},
// ---------- perennials ----------
{id:'catmint-walker',n:"Catmint 'Walker's Low'",b:'Nepeta × faassenii',t:'perennial',h:[2,3],w:[3,3],s:[4,6,12],ev:0,nat:0,dr:1,mt:1,so:'cls',mo:'d',bm:[4,5,6,7,8,9],bc:'blue',col:'#7D86C9',tg:['cottage','pollinator','lowmaint','meadow'],nt:'Shear after first flush for rebloom.'},
{id:'salvia-maynight',n:"Salvia 'May Night'",b:'Salvia nemorosa',t:'perennial',h:[1.5,2],w:[1.5,1.5],s:[5,6,12],ev:0,nat:0,dr:1,mt:1,so:'cls',mo:'dm',bm:[5,6,7],bc:'purple',col:'#5B3FA0',tg:['cottage','pollinator','modern'],nt:'Deadhead to rebloom.'},
{id:'echinacea',n:'Purple coneflower',b:'Echinacea purpurea',t:'perennial',h:[2,3],w:[1.5,2],s:[5,6,12],ev:0,nat:1,dr:0,mt:1,so:'cls',mo:'dm',bm:[6,7,8],bc:'pink',col:'#C25A9A',tg:['native','pollinator','cottage','meadow'],nt:'Leave seed heads for goldfinches.'},
{id:'rudbeckia',n:"Black-eyed Susan 'Goldsturm'",b:'Rudbeckia fulgida',t:'perennial',h:[2,2.5],w:[2,2],s:[4,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'dm',bm:[7,8,9],bc:'yellow',col:'#E5B92B',tg:['native','pollinator','cottage','meadow'],nt:'Spreads into a mass.'},
{id:'coreopsis',n:"Threadleaf coreopsis 'Zagreb'",b:'Coreopsis verticillata',t:'perennial',h:[1,2],w:[1.5,2],s:[6,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'d',bm:[6,7,8],bc:'yellow',col:'#F0CF3A',tg:['native','pollinator','meadow'],nt:'Fine foliage; drought tolerant.'},
{id:'amsonia',n:"Threadleaf bluestar 'Hubricht's'",b:'Amsonia hubrichtii',t:'perennial',h:[2,3],w:[3,3],s:[4,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'dm',bm:[4,5],bc:'blue',col:'#9BB3D6',tg:['native','modern','meadow','lowmaint'],nt:'Feathery; gold fall color.'},
{id:'baptisia',n:"False indigo 'Blueberry Sundae'",b:'Baptisia australis',t:'perennial',h:[3,3],w:[3,3],s:[5,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'d',bm:[4,5],bc:'blue',col:'#3F55A8',tg:['native','pollinator','meadow'],nt:'Long lived; do not move once planted.'},
{id:'heuchera-bride',n:"Heuchera 'Autumn Bride'",b:'Heuchera villosa',t:'perennial',h:[1.5,2],w:[2,2],s:[1,3,6],ev:1,nat:1,dr:1,mt:1,so:'cl',mo:'m',bm:[9,10],bc:'white',col:'#9DBF5A',tg:['woodland','native','pollinator'],nt:'Native heuchera that handles Southern heat.'},
{id:'hellebore',n:'Lenten rose',b:'Helleborus × hybridus',t:'perennial',h:[1,1.5],w:[1.5,2],s:[0,1,5],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[2,3,4],bc:'pink',col:'#B98AA8',tg:['woodland','lowmaint'],nt:'Late-winter flowers; evergreen.'},
{id:'hosta-halcyon',n:"Hosta 'Halcyon'",b:'Hosta',t:'perennial',h:[1,1.5],w:[2,3],s:[0,1,4],ev:0,nat:0,dr:0,mt:2,so:'cl',mo:'m',bm:[7,8],bc:'purple',col:'#7E9DB0',tg:['woodland','cottage'],nt:'Blue leaves; deer and slugs eat it.'},
{id:'phlox-div',n:'Woodland phlox',b:'Phlox divaricata',t:'perennial',h:[1,1],w:[1,1.5],s:[1,3,5],ev:0,nat:1,dr:0,mt:1,so:'cl',mo:'m',bm:[4],bc:'blue',col:'#8D9AD9',tg:['woodland','native','pollinator'],nt:'Spring blue drifts.'},
{id:'lavender',n:"Lavender 'Phenomenal'",b:'Lavandula × intermedia',t:'perennial',h:[2,3],w:[2,3],s:[6,8,12],ev:1,nat:0,dr:1,mt:2,so:'s',mo:'d',bm:[6,7],bc:'purple',col:'#8A73C4',tg:['cottage','pollinator','modern'],nt:'Handles humidity; needs sharp drainage, not wet clay.'},
{id:'agastache',n:"Anise hyssop 'Blue Fortune'",b:'Agastache',t:'perennial',h:[2,3],w:[2,2],s:[6,6,12],ev:0,nat:0,dr:1,mt:1,so:'ls',mo:'d',bm:[7,8,9],bc:'blue',col:'#6C78C4',tg:['pollinator','cottage','meadow'],nt:'Bee and butterfly magnet.'},
{id:'sedum-aj',n:"Sedum 'Autumn Joy'",b:'Hylotelephium',t:'perennial',h:[1.5,2],w:[2,2],s:[6,6,12],ev:0,nat:0,dr:0,mt:1,so:'ls',mo:'d',bm:[8,9,10],bc:'pink',col:'#B8546A',tg:['pollinator','modern','lowmaint'],nt:'Fall flowers; winter seed heads.'},
{id:'daylily-stella',n:"Daylily 'Stella de Oro'",b:'Hemerocallis',t:'perennial',h:[1,1.5],w:[1.5,2],s:[5,6,12],ev:0,nat:0,dr:0,mt:1,so:'cls',mo:'dm',bm:[5,6,7,8],bc:'yellow',col:'#E8A52A',tg:['cottage','lowmaint'],nt:'Reblooming; deer eat buds.'},
{id:'geranium-rozanne',n:"Hardy geranium 'Rozanne'",b:'Geranium',t:'perennial',h:[1.5,2],w:[2,3],s:[4,6,12],ev:0,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[5,6,7,8,9,10],bc:'blue',col:'#6F7FD0',tg:['cottage','pollinator'],nt:'Blooms May to frost.'},
{id:'aster-oct',n:"Aromatic aster 'October Skies'",b:'Symphyotrichum oblongifolium',t:'perennial',h:[1.5,2],w:[2,3],s:[6,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'d',bm:[10],bc:'blue',col:'#7F86D8',tg:['native','pollinator','meadow'],nt:'Late food for migrating monarchs.'},
{id:'solidago',n:"Goldenrod 'Golden Fleece'",b:'Solidago sphacelata',t:'perennial',h:[1.5,2],w:[1.5,2],s:[4,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'dm',bm:[9,10],bc:'yellow',col:'#E0C23A',tg:['native','pollinator','meadow'],nt:'Compact, clump-forming goldenrod.'},
// ---------- grasses and grass-like ----------
{id:'muhly',n:'Pink muhly grass',b:'Muhlenbergia capillaris',t:'grass',h:[3,3],w:[3,3],s:[6,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'d',bm:[9,10],bc:'pink',col:'#D98AB4',tg:['native','modern','meadow','lowmaint'],nt:'Pink clouds in fall.'},
{id:'bluestem',n:"Little bluestem 'Standing Ovation'",b:'Schizachyrium scoparium',t:'grass',h:[2,3],w:[1.5,2],s:[6,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'d',bm:[8,9],bc:'',col:'#7F9AA6',tg:['native','meadow','modern'],nt:'Blue summer, copper fall; stays upright.'},
{id:'pennisetum',n:"Fountain grass 'Hameln'",b:'Pennisetum alopecuroides',t:'grass',h:[2,3],w:[2,3],s:[5,6,12],ev:0,nat:0,dr:1,mt:1,so:'cls',mo:'m',bm:[8,9],bc:'',col:'#B3AF7A',tg:['modern','meadow','lowmaint'],nt:'Soft plumes late summer.'},
{id:'panicum',n:"Switchgrass 'Northwind'",b:'Panicum virgatum',t:'grass',h:[4,6],w:[2,2.5],s:[5,6,12],ev:0,nat:1,dr:1,mt:1,so:'cls',mo:'dmw',bm:[8,9],bc:'',col:'#6F8A6A',tg:['native','modern','meadow'],nt:'Upright screen; gold in fall.'},
{id:'hakone',n:"Japanese forest grass 'All Gold'",b:'Hakonechloa macra',t:'grass',h:[1,1.5],w:[1.5,2],s:[2,3,5],ev:0,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#D7C64A',tg:['woodland','modern'],nt:'Lights up shade; slow to fill.'},
{id:'carex-everillo',n:"Sedge 'Everillo'",b:'Carex oshimensis',t:'grass',h:[1,1.5],w:[1.5,2],s:[1,3,5],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'mw',bm:[],bc:'',col:'#C9D24A',tg:['woodland','modern','lowmaint'],nt:'Evergreen chartreuse fountain.'},
{id:'liriope',n:"Liriope 'Big Blue'",b:'Liriope muscari',t:'grass',h:[1,1.5],w:[1,1.5],s:[0,3,12],ev:1,nat:0,dr:1,mt:1,so:'cls',mo:'dm',bm:[8,9],bc:'purple',col:'#4D6B4A',tg:['lowmaint','modern'],nt:'Classic edging; clumping type, not spreading.'},
// ---------- ferns ----------
{id:'fern-autumn',n:'Autumn fern',b:'Dryopteris erythrosora',t:'fern',h:[1.5,2],w:[1.5,2],s:[0,1,4],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#A5763E',tg:['woodland','lowmaint'],nt:'Copper new fronds; semi-evergreen.'},
{id:'fern-christmas',n:'Christmas fern',b:'Polystichum acrostichoides',t:'fern',h:[1.5,2],w:[2,2],s:[0,1,4],ev:1,nat:1,dr:1,mt:1,so:'cl',mo:'dm',bm:[],bc:'',col:'#3D6B3B',tg:['woodland','native','lowmaint'],nt:'Native evergreen fern; handles dry shade.'},
{id:'fern-painted',n:'Japanese painted fern',b:'Athyrium niponicum',t:'fern',h:[1,1.5],w:[1.5,2],s:[0,1,4],ev:0,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#A3A8B8',tg:['woodland'],nt:'Silver and burgundy fronds.'},
// ---------- groundcovers and edging ----------
{id:'phlox-sub',n:'Creeping phlox',b:'Phlox subulata',t:'ground',h:[0.5,0.5],w:[1.5,2],s:[5,6,12],ev:1,nat:1,dr:0,mt:1,so:'cls',mo:'d',bm:[3,4],bc:'pink',col:'#E58FC0',tg:['native','cottage','pollinator'],nt:'Spring carpet over edges.'},
{id:'mondo-dwarf',n:'Dwarf mondo grass',b:'Ophiopogon japonicus',t:'ground',h:[0.25,0.5],w:[0.5,1],s:[0,1,6],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[],bc:'',col:'#2C4A2E',tg:['modern','woodland','lowmaint'],nt:'Tidy dark green edging.'},
{id:'packera',n:'Golden ragwort',b:'Packera aurea',t:'ground',h:[0.5,1.5],w:[1,1.5],s:[1,3,6],ev:1,nat:1,dr:1,mt:1,so:'cl',mo:'mw',bm:[4,5],bc:'yellow',col:'#D4B83A',tg:['woodland','native','pollinator'],nt:'Native spreading groundcover; yellow in spring.'},
{id:'ajuga',n:"Bugleweed 'Chocolate Chip'",b:'Ajuga reptans',t:'ground',h:[0.25,0.25],w:[1,1],s:[0,1,6],ev:1,nat:0,dr:1,mt:1,so:'cl',mo:'m',bm:[4,5],bc:'blue',col:'#5A4A5E',tg:['woodland','cottage'],nt:'Dark leaves, blue spring spikes.'},
{id:'tiarella',n:'Foamflower',b:'Tiarella cordifolia',t:'ground',h:[0.5,1],w:[1,1.5],s:[0,1,4],ev:1,nat:1,dr:1,mt:1,so:'cl',mo:'m',bm:[4,5],bc:'white',col:'#C7D6B8',tg:['woodland','native','pollinator'],nt:'Native; frothy white spring flowers.'},
{id:'chrysogonum',n:'Green and gold',b:'Chrysogonum virginianum',t:'ground',h:[0.5,0.5],w:[1,1.5],s:[1,3,6],ev:1,nat:1,dr:1,mt:1,so:'cl',mo:'m',bm:[4,5,6],bc:'yellow',col:'#D2B930',tg:['woodland','native','pollinator'],nt:'Native groundcover; yellow stars in spring.'},
{id:'pachy-proc',n:'Allegheny spurge',b:'Pachysandra procumbens',t:'ground',h:[0.5,1],w:[1,1],s:[0,1,4],ev:0,nat:1,dr:1,mt:1,so:'cl',mo:'m',bm:[3,4],bc:'white',col:'#6E8C5C',tg:['woodland','native'],nt:'Native pachysandra; mottled leaves.'}
];

/* Styles. w = weight per tag in scoring, ev = target evergreen share,
   spr = species per row, drift = group sizes for perennials and grasses,
   sym = mirror the layout, accent = corner accent kinds. */
const THEMES = {
  native:  {name:'Native and pollinator', w:{native:3,pollinator:2}, ev:0.3, spr:{back:2,mid:2,front:3}, drift:[3,5], sym:false, accent:['tree'],
            blurb:'Southeast natives chosen for bees, butterflies and birds, set in drifts.'},
  modern:  {name:'Modern minimal', w:{modern:3}, ev:0.6, spr:{back:1,mid:1,front:1}, drift:[99], sym:true, accent:['columnar','tree'],
            blurb:'Few plants repeated in clean rows; evergreen structure and grasses.'},
  cottage: {name:'Cottage', w:{cottage:3,pollinator:1.5}, ev:0.2, spr:{back:2,mid:3,front:3}, drift:[3,5], sym:false, accent:['tree'],
            blurb:'Layered flowering shrubs and perennials with a long bloom season.'},
  lowmaint:{name:'Low-maintenance evergreen', w:{lowmaint:3}, ev:0.75, spr:{back:1,mid:2,front:1}, drift:[3,5], sym:true, accent:['columnar','tree'],
            blurb:'Year-round green, little pruning, tough plants.'},
  meadow:  {name:'Naturalistic meadow', w:{meadow:3,native:1}, ev:0.1, spr:{back:2,mid:3,front:3}, drift:[5,7], sym:false, accent:[],
            blurb:'Grasses and perennials in loose drifts; best in full sun.'},
  woodland:{name:'Shade woodland', w:{woodland:3,native:1}, ev:0.5, spr:{back:2,mid:2,front:3}, drift:[3,5], sym:false, accent:['tree','columnar'],
            blurb:'Ferns, hellebores and shade shrubs for spots with little sun.'}
};

if (typeof window !== 'undefined') { window.PLANTS = PLANTS; window.THEMES = THEMES; }
if (typeof module !== 'undefined') module.exports = {PLANTS, THEMES};
