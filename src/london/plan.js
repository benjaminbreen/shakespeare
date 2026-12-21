// The two historic surveys meet the surviving hand-built streets here.
// Coordinates are [north, east] from Cheap. See Sources.md for dating.
import { traces } from './traces.js'
import { landings } from '../bridge/plan.js'
import { wharfEdge } from '../south/plan.js'
import { crossings } from '../world/atlas.js'
export const survey = traces.map(([source,name,width,points])=>({source,name,width,points}))
const way = (name,width,...points)=>survey.push({name,width,points})

// Reserve and pave a clear approach between each stair head and its lane.
for (const { z, name, approach } of landings)
  if (approach) way(name, 3.6, [wharfEdge,z], [approach,z])

// The western approach and the precinct of St Paul's. Both bridges
// span the open Fleet. No continuation of the ditch inland as a road.
way('The Strand',8,[-55.5,-645.1],[-87,-708],[-111,-747],[-148,-795],[-180,-827])
way('Milford Lane',4,[-111,-747],[-140,-731],[-177,-728],[-215,-710])
way('Temple Lane',4,[-26.9,-525.9],[-69,-524],[-110,-516],[-175,-506],[-224,-501])
way('Inner Temple',3.4,[-120.8,-617],[-127,-590],[-124,-567],[-116,-538],[-110,-516])
way('Temple Churchyard',3.5,[-70.8,-572.2],[-91,-576],[-127,-590])
way('Whitefriars',3.1,[-175,-506],[-169,-491],[-172,-461])
way('Bridewell',4,[-97.3,-474.2],[-120,-439],[-139,-418],[-184,-405],[-220,-397])
way('St Bride’s Churchyard',3.6,[-54,-405.6],[-81,-412],[-90,-423],[-85,-439])
way('Blackfriars',4.8,[-84.3,-334.7],[-90,-312],[-94,-293],[-116,-266])
way('Blackfriars Stairs',4,[-233,-323],[-250,-318])
way('Castle Lane',3.1,[-164,-300],[-199,-294],[-238,-291])
way('Carter Lane',5,[-94,-293],[-98,-269],[-127,-238],[-134,-226],[-134,-212])
way('Creed Lane',4,[-32,-271],[-66,-267],[-98,-269])
way('Ave Maria Lane',5,[-32,-271],[12,-268],[38,-259])
way('Paternoster Row',4,[38,-259],[40,-233],[36,-203],[42,-165],[45,-121],[45,-70])
way('Paul’s Alley',3,[42,-165],[35,-161],[23,-161])
way('St Andrew’s Hill',4,[-116,-266],[-144,-272],[-192,-271],[-240,-265])
way('Knightrider Street',4,[-164,-300],[-168,-259],[-164.5,-203])
way('Thames Street',6,[-233,-323],[-238,-291],[-240,-265],[-237.5,-211])
way('St Martin’s le Grand',6,[22.35,-70],[45,-70],[79,-68],[118.6,-70],[135,-70])
way('Christ’s Hospital',3.2,[76.2,-260],[93,-251],[107,-212],[95,-189],[64.6,-189.6])
way('Greyfriars',3,[107,-212],[114,-190],[123,-133],[118.6,-70])

// West Smithfield was a market space with several exits.
way('West Smithfield',11,[156,-314.8],[185.9,-321.5],[211.5,-335.4],[238,-334],[258,-327],[287,-314],[316.2,-311],[347,-314])
way('Bartholomew Close',5,[185.9,-321.5],[192,-298],[217,-284],[240,-272],[258,-327])
way('Cloth Fair',4,[240,-272],[259,-262],[282,-271],[287,-314])
way('St John’s Gate',5,[386.1,-349.1],[405,-367],[411,-395],[392.1,-433.5])
way('St Bartholomew’s Hospital',3,[191.7,-214.6],[164,-242],[150,-279],[144.9,-302.8])
way('Aldersgate',3,[153.5,-61],[158,-37],[147,-4])
way('London Wall',4,[178,33],[174.2,40.5],[166.3,56.2],[168,68],[164.5,101.9],[160,116])
way('Cripplegate',5,[178,33],[207,28],[221,23],[240,17])
way('Moorgate',5,[164.5,101.9],[189.4,112.3])
way('St Lawrence Lane',4,[20,53],[38,53],[65.1,54])
way('Ironmonger Lane',3.6,[20,69.7],[37,69.7],[56.8,69.3])
way('Old Jewry',4,[20,90],[38,90],[44,93])
way('Guildhall Yard',6,[65.1,54],[80,56],[91,56])
way('Aldermanbury',3,[83,36],[80,56],[82,76])
way('Broad Street',5,[40,114],[76,110],[92,115],[127,111],[160,116])
way('Exchange Alley',3,[0,110],[20,110],[40,110],[41,107])
way('Threadneedle Street',3.7,[20,102],[20,97],[26,97],[40,97],[41,107],[40,114],[40,121.5],[23,121.5],[23,136])
way('Throgmorton Street',3,[44,93],[52,101],[52,113])
way('Bartholomew Lane',3,[40,97],[44,93])
way('Lombard Street',4.8,[-20,86],[-36,86],[-46,90],[-59,101],[-74,112],[-84,115],[-95.5,115])
way('Birchin Lane',3.4,[-20,105],[-37,105],[-59,101])
way('Pope’s Head Alley',2.6,[-20,96],[-35,96],[-46,90])
way('Lombard Street',4.8,[-95.5,115],[-95.5,136])
way('Gracechurch Street',5.8,[-164.5,20],[-164.5,32],[-151,46],[-135,70],[-116,109],[-109,126],[-95.5,126],[-95.5,136])
way('St Clement’s Lane',3.3,[-164.5,32],[-133,28],[-109,39],[-95.5,39.8])
way('Nicholas Lane',3.5,[-135,70],[-122,67],[-108,71],[-95.5,71])
way('St Martin’s Lane',3.2,[-133,28],[-128,18],[-130,11])
way('St Swithin’s Lane',3.1,[-109,39],[-117,22],[-113,10])

// The port east of the bridge. The street on the river is distinct
// from Tower Street. The alleys reach it on either side of Billingsgate.
way('Little Eastcheap',6,[-164.5,20],[-164.5,57])
way('Philpot Lane',4.6,[-95.5,126],[-108,126],[-111,118],[-123,103],[-134,90],[-160.9,78])
way('Pudding Lane',3.6,[-164.5,43],[-185,40],[-217,42],[-237,40])
way('Botolph Alley',2.7,[-181,20],[-186,41],[-182.4,72])
way('St George’s Lane',2.9,[-182.4,72],[-205,67],[-221,62],[-238,61])
way('Billingsgate',6,[-214,79.1],[-230,81],[-239,79],[-255,77])
way('Thames Street',6,[-237.5,20],[-237,40],[-238,61],[-239,79],[-238,105],[-234,131],[-231.3,170.1],[-240.4,194.4],[-239,216],[-219,224])
way('St Dunstan’s Hill',3,[-200.6,122.3],[-218,114],[-238,105])
way('Harp Lane',3,[-221.1,136.5],[-234,131])
way('Tower Hill',8,[-219,224],[-206,247],[-190,249],[-177.1,267.2],[-170,294],[-163,325],[-147,355],[-131.6,376.6])
way('Petty Wales',3.7,[-219,224],[-233,230],[-255,233])
way('Great Tower Wharf',4.8,[-206,247],[-227,255],[-252,264],[-254,301],[-252,331],[-249,359])
way('East Smithfield',5,[-131.6,376.6],[-143,400],[-146,433],[-142,479],[-155,524],[-164,572])
way('St Katherine’s Lane',4,[-142,479],[-178,466],[-217,458],[-245,444])
way('St Katherine’s',4,[-249,359],[-219,377],[-191,388],[-143,400])
way('Crutched Friars',4,[-53,356],[-36.6,345.9],[-31.8,338.5])
way('St Mary Axe',4,[-.7,233.5],[14,241],[42,254],[84,271],[102,278])
way('Bevis Marks',4,[102,278],[77,301],[54,315],[9.9,292.9])
way('Bury Street',3,[54,315],[26,302],[9.9,292.9])
way('Houndsditch',4,[154,301],[162,262],[168,225],[162,201])
const [north,east]=crossings.find(q=>q.id==='ditch').from
way('Houndsditch',3,[162,201],[167,190],[north,east])
way('Spital Fields',4,[162,201],[195,222],[220,268],[210.9,329.5])
way('The Spital',3.5,[195,222],[244,228],[269,245],[291,249],[330,246],[375.2,304.2])
way('Wormwood Street',3.8,[124,255],[131,213],[132,201])
way('The Wall',3,[132,201],[141,199],[162,201])
way('Camomile Street',4,[102,278],[124,255])

way('Hog Lane',4,[79.5,479.9],[145,458],[218.5,451.5],[260,454],[313,466])

// Two playing inns: a gate from the street and a yard behind, kept open
// for the galleries and stables (london/grounds/inns.js).
way('Cross Keys yard',3.4,[-141,61],[-131,54.4])
way('Cross Keys yard',12,[-131,54.4],[-119.4,46.7])
way('Bel Savage yard',3.4,[-30,-342],[-18,-340.8])
way('Bel Savage yard',12,[-18,-340.8],[-4,-339.4])

// Wall faces terminate at gate jambs. Gaps also mark posterns.
export const circuit = [
  [[-181,-311],[-98,-302],[-40,-298]], [[-28,-298],[42,-293],[87,-288]],
  [[99,-287],[124,-250],[139,-190],[143,-122],[139,-76]],
  [[139,-64],[149,-47],[178,-42],[199,-28],[214,18]],
  [[215,31],[193,52],[180,87],[179,102]], [[178,114],[175,120]],
  [[138,246],[113,285],[82,338],[37,369],[18,379]],
  [[6,391],[-52,380],[-119,359],[-163,336],[-184,331]],
]
export const fleet = [[-259.5,-362],[-211,-364],[-117,-362],[-62,-365],[-28.6,-368],
  [30,-374],[87,-381],[127,-394],[153,-399],[214,-408],[264,-416],[317,-414],[352,-420],[389,-437],[426,-466]]
// Leave Tower Wharf open on the river side of the fortress.
export const channels = [
  {points:fleet,width:9},
  {points:[[-242,263],[-204,263],[-187,267],[-181,277],[-181,320],[-189,335],[-203,340],[-245,340]],width:7},
]
export const monuments=[]
function building(kind,name,x,z,width,depth,angle=-Math.PI/2){
  monuments.push({kind,name,x,z,width,depth,angle})
}
building('ludgate','Ludgate',-34,-298,12,6,Math.PI)
building('newgate','Newgate',90.1,-291.7,12,6,-2.72)
building('aldersgate','Aldersgate',139,-67.4,12,6,1.06)
building('cripplegate','Cripplegate',213,26,12,6,1.92)
building('moorgate','Moorgate',179,108,12,6,1.17)
building('aldgate','Aldgate',11.3,385.3,12,6,1.03)
building('johnsgate','St John’s Gate',386.1,-349.1,11,7,-.83)
building('tower','Tower of London',-217,301,63,58, -Math.PI/2)
building('guildhall','Guildhall',103,56,22,13)
building('exchange','Royal Exchange',29.5,110,19,17)
building('temple','Temple Church',-105,-553,15,31,Math.PI)
building('church:bride','St Bride’s',-64,-427,11,23,Math.PI)
building('church:dunstan','St Dunstan in the West',-10,-594,11,24,Math.PI)
building('mtemple','Middle Temple Hall',-161,-588,22,12,Math.PI)
building('bridewell','Bridewell',-163,-425,23,16,0)
building('church:andrew','St Andrew Holborn',144,-478,12,24,Math.PI)
building('church:sepulchre','St Sepulchre',116,-320,12,22,Math.PI)
building('church:bartholomew','St Bartholomew the Great',270,-244,14,33,Math.PI)
building('charterhouse','Charterhouse',351,-259,25,14)
building('church:giles','St Giles without Cripplegate',198,8,13,20,Math.PI)
building('church:cree','St Katharine Cree',-9,298,11,23,Math.PI)
building('church:olave','St Olave Hart Street',-129,230,11,20,Math.PI)
building('church:allhallows','All Hallows by the Tower',-189,220,11,21,Math.PI)
building('leadenhall','Leadenhall',-11,186,22,14,Math.PI/2)
building('church:botolph','St Botolph without Aldgate',44,386,12,21,Math.PI)
building('katherine','St Katherine’s Hospital',-225,411,20,14)
building('church:botolphAld','St Botolph Aldersgate',179,-87,11,21,0)
building('grays','Gray’s Inn',236,-674,24,13)
building('lincoln','Lincoln’s Inn',60,-695,24,14,0)
// Staple Inn faces Holborn by the Bars; the postern stands where Tower Hill
// crosses the line of the wall.
building('staple','Staple Inn',169.6,-650,20,9,1.644)
building('postern','The Tower Postern',-153.5,342,12,4,.49)
building('church:greyfriars','Christ Church, Greyfriars',80,-222,13,28,Math.PI)
building('katherine','St Bartholomew’s Hospital',175,-285,20,14,Math.PI)

const n=Math.PI/2
export const addresses=[
 ['ludgate','Ludgate',[-32,-271,-.06,-.08],'gate'],
 ['blackfriars','Blackfriars',[-90,-312,1.61,.03],'street'],
 ['fleet','Fleet Bridge',[-29.7,-380.6,3.08,-.015],'water'],
 ['bridewell','Bridewell',[-184,-405,.78,.02],'palace'],
 ['temple','Temple Church',[-91,-576,-2.7,-.12],'church'],
 ['bar','Temple Bar',[-55.5,-645.1,2.72,.03],'street'],
 ['lincoln','Lincoln’s Inn',[62.1,-642.1,0,.03],'inn'],
 ['holborn','Holborn',[161.1,-448,-2.88,.03],'street'],
 ['newgate','Newgate',[76.2,-260,.45,-.1],'gate'],
 ['smithfield','West Smithfield',[211.5,-335.4,1.73,.045],'market'],
 ['cloth','Cloth Fair',[259,-262,2.59,-.08],'market'],
 ['charterhouse','Charterhouse',[336,-267,2.08,-.07],'palace'],
 ['john','St John’s Gate',[371,-336.5,.86,-.08],'gate'],
 ['aldersgate','Aldersgate',[118.6,-70,1.7,-.08],'gate'],
 ['barbican','Barbican',[287.9,-54.6,n,.04],'street'],
 ['cripplegate','Cripplegate',[178,33,1.39,-.04],'gate'],
 ['moor','Moorgate',[164.5,101.9,2.0,-.07],'gate'],
 ['guildhall','Guildhall',[80,56,n,-.06],'palace'],
 ['exchange','Royal Exchange',[29.5,110,n,-.09],'market'],
 ['leadenhall','Leadenhall',[1.7,158,2.95,.03],'market'],
 ['billingsgate','Billingsgate',[-239,79,-n,.04],'water'],
 ['tower','Tower of London',[-170,294,-1.75,-.13],'castle'],
 ['minories','The Minories',[-131.6,376.6,n,.06],'street'],
 ['aldgate','Aldgate',[32.9,397.7,-1.03,-.09],'gate'],
 ['whitechapel','Whitechapel',[104.8,528.1,1,.04],'street'],
 ['katherine','St Katherine’s',[-191,388,-2.5,.03],'church'],
]
