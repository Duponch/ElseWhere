/** Schema 628: ruined ancient buildings of the base game (Buildings_Ancient*.xml,
 * ThingDefs of Core 1.6.4871) as inert originals. Pure facts, no runtime,
 * navigation or generation dependency: every table of the game that must know
 * a kind spreads this one. Labels are written for Elsewhere.
 *
 * Shared Core facts: Category Building, Light terrain affordance, not
 * minifiable, no cost list (nothing is refunded by deconstruction, which
 * only exists where the Def allows it), isInert (no ticker work),
 * BuildingBase filthLeaving Filth_RubbleBuilding. Passability is
 * PassThroughOnly (a path cost, no standing) except the shipping container,
 * which is Impassable. Not claimable unless the Def inherits BuildingBase
 * directly and leaves the default (the indoor furniture). */
export type AncientDecorFamily628='container'|'beacon'|'crate'|'machine'|'toilet'|'cannon'|'engine'|'fence'|'tank'|'trap'|'cart'|'hydrant'|'wheel'|'vehicle'|'frame'|'walker'|'dropship'|'pipe'|'wire'|'lamp'|'rack'|'barrel'|'appliance'|'table'|'bigmachine'|'generator'|'recharger'|'turret'|'gestator'|'cylinder';
export interface AncientDecorFacts628 {
  readonly def:string;readonly label:string;readonly family:AncientDecorFamily628;
  readonly width:number;readonly depth:number;readonly hitPoints:number;
  /** ThingDef.fillPercent: cover and shot blocking. */
  readonly fill:number;readonly flammability:number;
  /** ThingDef.pathCost, in Core units (one tick of delay per 10). */
  readonly pathCost:number;readonly impassable:boolean;readonly rotatable:boolean;
  /** building.deconstructible; false means the wreck can only be destroyed by damage. */
  readonly deconstructible:boolean;readonly claimable:boolean;readonly coreWork:number;
  /** killedLeavings: ChunkSlagSteel count dropped when the building is destroyed by damage. */
  readonly slag:number;
}
const row=(def:string,label:string,family:AncientDecorFamily628,width:number,depth:number,hitPoints:number,fill:number,flammability:number,pathCost:number,impassable:0|1,rotatable:0|1,deconstructible:0|1,claimable:0|1,coreWork:number,slag:number):AncientDecorFacts628=>Object.freeze({def,label,family,width,depth,hitPoints,fill,flammability,pathCost,impassable:impassable===1,rotatable:rotatable===1,deconstructible:deconstructible===1,claimable:claimable===1,coreWork,slag});
export const ANCIENT_DECOR_628={
  'ancient-large-container':row('AncientLargeContainer','Conteneur ancien','container',3,5,500,1.0,0.0,0,1,1,0,0,200,3),
  'ancient-ship-beacon':row('AncientShipBeacon','Balise de navigation ancienne','beacon',1,1,50,0.3,0.0,50,0,0,1,0,200,0),
  'ancient-large-crate':row('AncientLargeCrate','Grande caisse ancienne','crate',1,1,220,0.5,0.0,50,0,0,1,0,60,0),
  'ancient-vending-machine':row('AncientVendingMachine','Distributeur automatique ancien','machine',1,1,250,0.5,0.0,50,0,0,1,0,50,0),
  'ancient-toilet':row('AncientToilet','Toilettes anciennes','toilet',1,1,50,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-long-crate':row('AncientLongCrate','Caisse longue ancienne','crate',1,1,180,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-small-crate':row('AncientSmallCrate','Petite caisse ancienne','crate',1,1,150,0.5,0.0,50,0,0,1,0,35,0),
  'ancient-mega-cannon-tripod':row('AncientMegaCannonTripod','Trépied de méga-canon ancien','cannon',3,3,1200,0.35,0.0,50,0,0,0,0,200,1),
  'ancient-mega-cannon-barrel':row('AncientMegaCannonBarrel','Tube de méga-canon ancien','cannon',1,2,900,0.15,0.0,50,0,1,1,0,200,0),
  'ancient-large-rusted-engine-block':row('AncientLargeRustedEngineBlock','Gros bloc moteur rouillé','engine',2,1,600,0.5,0.0,50,0,0,1,0,60,0),
  'ancient-rusted-engine-block':row('AncientRustedEngineBlock','Bloc moteur rouillé','engine',1,1,350,0.5,0.0,50,0,0,1,0,60,0),
  'ancient-fence':row('AncientFence','Clôture ancienne','fence',1,1,50,0.55,1.0,60,0,0,1,0,70,0),
  'ancient-tank':row('AncientTank','Char ancien en ruine','tank',5,3,2000,0.5,0.0,50,0,0,0,0,3000,6),
  'ancient-tank-trap':row('AncientTankTrap','Hérisson antichar ancien','trap',2,2,500,0.5,0.0,50,0,0,0,0,200,1),
  'ancient-shopping-cart':row('AncientShoppingCart','Chariot de courses ancien','cart',1,1,150,0.5,0.0,50,0,0,1,0,30,0),
  'ancient-postbox':row('AncientPostbox','Boîte aux lettres ancienne','machine',1,1,200,0.5,0.0,50,0,0,1,0,45,0),
  'ancient-air-conditioner':row('AncientAirConditioner','Climatiseur ancien','machine',1,1,200,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-atm':row('AncientATM','Distributeur de billets ancien','machine',1,1,200,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-washing-machine':row('AncientWashingMachine','Machine à laver ancienne','machine',1,1,200,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-hydrant':row('AncientHydrant','Bouche d’incendie ancienne','hydrant',1,1,200,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-wheel':row('AncientWheel','Roue ancienne','wheel',1,1,150,0.5,0.0,50,0,0,1,0,30,0),
  'ancient-giant-wheel':row('AncientGiantWheel','Roue géante ancienne','wheel',2,2,300,0.5,0.0,50,0,0,1,0,60,0),
  'ancient-rusted-car':row('AncientRustedCar','Voiture rouillée','vehicle',2,4,600,0.5,0.0,50,0,1,0,0,3000,2),
  'ancient-rusted-truck':row('AncientRustedTruck','Camion rouillé','vehicle',2,4,600,0.5,0.0,50,0,1,0,0,3000,2),
  'ancient-rusted-jeep':row('AncientRustedJeep','Jeep rouillée','vehicle',3,5,1800,0.5,0.0,50,0,1,0,0,3000,2),
  'ancient-rusted-car-frame':row('AncientRustedCarFrame','Carcasse de voiture rouillée','frame',2,3,350,0.5,0.0,50,0,1,0,0,3000,2),
  'ancient-warwalker-torso':row('AncientWarwalkerTorso','Torse de marcheur de guerre ancien','walker',4,6,4000,0.5,0.0,50,0,1,0,0,3000,4),
  'ancient-rusted-dropship':row('AncientRustedDropship','Vaisseau de transport rouillé','dropship',6,5,4000,0.5,0.0,50,0,0,0,0,3000,4),
  'ancient-warwalker-claw':row('AncientWarwalkerClaw','Pince de marcheur de guerre ancien','walker',1,2,2000,0.5,0.0,50,0,1,0,0,3000,1),
  'ancient-warwalker-leg':row('AncientWarwalkerLeg','Jambe de marcheur de guerre ancien','walker',2,4,2000,0.5,0.0,50,0,1,0,0,3000,1),
  'ancient-mini-warwalker-remains':row('AncientMiniWarwalkerRemains','Restes de mini-marcheur de guerre','walker',5,3,1800,0.5,0.0,50,0,0,0,0,3000,4),
  'ancient-warspider-remains':row('AncientWarspiderRemains','Restes d’araignée de guerre','walker',5,5,4000,0.5,0.0,50,0,0,0,0,3000,6),
  'ancient-pipeline-section':row('AncientPipelineSection','Tronçon de pipeline ancien','pipe',2,1,400,0.5,0.0,50,0,0,1,0,500,6),
  'ancient-warwalker-foot':row('AncientWarwalkerFoot','Pied de marcheur de guerre ancien','walker',2,2,600,0.5,0.0,50,0,0,0,0,3000,6),
  'ancient-apc':row('AncientAPC','Transporteur blindé ancien','vehicle',5,3,2000,0.5,0.0,50,0,0,0,0,3000,6),
  'ancient-warwalker-shell':row('AncientWarwalkerShell','Carapace de marcheur de guerre ancien','walker',5,3,2000,0.5,0.0,50,0,0,0,0,3000,6),
  'ancient-jet-engine':row('AncientJetEngine','Turboréacteur ancien','engine',3,2,2000,0.5,0.0,50,0,0,0,0,3000,6),
  'ancient-dropship-engine':row('AncientDropshipEngine','Moteur de vaisseau de transport ancien','engine',3,2,2000,0.5,0.0,50,0,0,0,0,3000,6),
  'ancient-pod-car':row('AncientPodCar','Voiture capsule ancienne','vehicle',3,2,600,0.5,0.0,50,0,0,0,0,3000,6),
  'ancient-razor-wire':row('AncientRazorWire','Fil barbelé ancien','wire',1,1,30,0.1,0.0,90,0,0,1,0,3000,0),
  'ancient-pipes':row('AncientPipes','Tuyaux anciens','pipe',1,1,50,0.5,1.0,50,0,0,1,0,200,0),
  'ancient-lamp':row('AncientLamp','Lampe ancienne','lamp',1,1,50,0.2,0.5,14,0,0,1,1,1,0),
  'ancient-system-rack':row('AncientSystemRack','Baie informatique ancienne','rack',1,3,250,0.4,0.5,50,0,1,1,1,1500,0),
  'ancient-barrel':row('AncientBarrel','Baril ancien','barrel',1,1,50,0.3,0.7,50,0,0,1,1,200,0),
  'ancient-microwave':row('AncientMicrowave','Micro-ondes ancien','appliance',1,1,50,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-kitchen-sink':row('AncientKitchenSink','Évier ancien','appliance',1,1,50,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-refrigerator':row('AncientRefrigerator','Réfrigérateur ancien','appliance',1,1,200,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-oven':row('AncientOven','Four ancien','appliance',1,1,50,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-stove':row('AncientStove','Cuisinière ancienne','appliance',1,1,50,0.5,0.0,50,0,0,1,0,40,0),
  'ancient-operating-table':row('AncientOperatingTable','Table d’opération ancienne','table',1,2,140,0.3,0.5,50,0,1,1,1,200,0),
  'ancient-machine':row('AncientMachine','Grosse machine ancienne','bigmachine',5,3,300,0.5,0.5,50,0,1,0,0,3000,3),
  'ancient-generator':row('AncientGenerator','Générateur ancien','generator',2,2,250,0.5,1.0,50,0,0,1,1,200,0),
  'ancient-basic-recharger':row('AncientBasicRecharger','Borne de recharge simple ancienne','recharger',3,1,500,0.5,0.5,50,0,1,1,0,1000,0),
  'ancient-standard-recharger':row('AncientStandardRecharger','Borne de recharge standard ancienne','recharger',3,2,500,0.5,0.5,50,0,0,1,0,1000,1),
  'ancient-mech-drop-beacon':row('AncientMechDropBeacon','Balise de largage mécanoïde ancienne','beacon',1,1,50,0.15,1.0,50,0,0,1,0,200,0),
  'ancient-security-turret':row('AncientSecurityTurret','Tourelle de sécurité ancienne','turret',1,1,100,0.5,0.0,50,0,0,1,0,200,0),
  'ancient-mech-gestator':row('AncientMechGestator','Gestateur mécanoïde ancien','gestator',3,2,150,0.5,0.5,50,0,1,0,0,1000,2),
  'ancient-mech-gestator-tank':row('AncientMechGestatorTank','Cuve de gestateur mécanoïde ancienne','gestator',2,2,150,0.5,0.5,50,0,1,0,0,1000,1),
  'ancient-large-mech-gestator':row('AncientLargeMechGestator','Grand gestateur mécanoïde ancien','gestator',4,3,1000,0.5,0.5,50,0,0,0,0,1000,3),
  'ancient-locker-bank':row('AncientLockerBank','Rangée de casiers anciens','rack',3,1,200,0.5,0.5,50,0,1,1,1,900,0),
  'ancient-display-bank':row('AncientDisplayBank','Rangée d’écrans anciens','rack',3,1,250,0.5,0.5,50,0,1,1,1,1500,0),
  'ancient-crate':row('AncientCrate','Caisse ancienne','crate',1,1,100,0.3,0.5,50,0,0,1,1,300,0),
  'ancient-equipment-blocks':row('AncientEquipmentBlocks','Blocs d’équipement anciens','bigmachine',4,2,200,0.5,0.5,50,0,1,0,0,2000,2),
  'ancient-storage-cylinder':row('AncientStorageCylinder','Cylindre de stockage ancien','cylinder',2,1,250,0.5,0.5,50,0,1,1,1,2000,0),
  'ancient-spacer-crate':row('AncientSpacerCrate','Caisse spatiale ancienne','crate',1,1,100,0.3,0.5,50,0,0,1,1,300,0),
  'ancient-military-crate':row('AncientMilitaryCrate','Caisse militaire ancienne','crate',1,1,100,0.3,0.5,50,0,0,1,1,300,0),
} as const satisfies Readonly<Record<string,AncientDecorFacts628>>;
export type AncientDecorKind628=keyof typeof ANCIENT_DECOR_628;
export const ANCIENT_DECOR_KINDS_628=Object.freeze(Object.keys(ANCIENT_DECOR_628) as AncientDecorKind628[]);
export const isAncientDecor628=(kind:unknown):kind is AncientDecorKind628=>typeof kind==='string'&&Object.hasOwn(ANCIENT_DECOR_628,kind);
export const ANCIENT_DECOR_SCHEMA_628=628;
export const ancientDecorFacts628=(kind:AncientDecorKind628):AncientDecorFacts628=>ANCIENT_DECOR_628[kind];
/** A per-kind table filled from the facts, spread into the game's Record<StructureKind,...> tables. */
export const decorTable628=<T>(make:(facts:AncientDecorFacts628,kind:AncientDecorKind628)=>T):Readonly<Record<AncientDecorKind628,T>>=>
  Object.freeze(Object.fromEntries(ANCIENT_DECOR_KINDS_628.map(kind=>[kind,make(ANCIENT_DECOR_628[kind],kind)]))) as Readonly<Record<AncientDecorKind628,T>>;
/** The decor with a glow (Lamp: CompGlower radius 5.5, colour (71,43,6)). */
export const ANCIENT_LAMP_GLOW_628=Object.freeze({radius:5.5,red:71,green:43,blue:6});
/** GenAdj.OccupiedRect: the anchor is the Thing's Position; an even size
 * starts on the anchor side and a quarter turn swaps the sides. */
export function ancientDecorCells628(entity:{kind:AncientDecorKind628;x:number;z:number;orientation?:number}):{x:number;z:number}[] {
  const facts=ANCIENT_DECOR_628[entity.kind],orientation=facts.rotatable?(entity.orientation??0):0;
  const width=orientation%2?facts.depth:facts.width,depth=orientation%2?facts.width:facts.depth;
  const x=entity.x-Math.floor((width-1)/2)-(width%2===0&&(orientation===2||orientation===3)?1:0);
  const z=entity.z-Math.floor((depth-1)/2)-(depth%2===0&&(orientation===1||orientation===2)?1:0);
  return Array.from({length:width*depth},(_,i)=>({x:x+i%width,z:z+Math.floor(i/width)}));
}
