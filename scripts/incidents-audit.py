#!/usr/bin/env python
"""Schema 627 audit: the IncidentDefs, game conditions and world objects of Core
1.6 next to their Elsewhere counterpart. Core values are read from the XML of the
game (Data/Core/Defs, path in CORE or the first argument); the Elsewhere column
is written here and checked by tests/incidents-audit-627.test.ts (values) and
tests/game-ender-627.test.ts (the game ender). Prints a Markdown table."""
import glob,sys,xml.etree.ElementTree as ET

sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

CORE=sys.argv[1] if len(sys.argv)>1 else 'E:/Steam/steamapps/common/RimWorld/Data/Core/Defs/'
STATUS={'ok':'identique','adapt':'adapté','absent':'absent'}

# Core def -> (Elsewhere identifier, Elsewhere values, status)
INCIDENTS={
 'Alphabeavers':('misc `alphabeavers`','poids 0,5 ; 30 j ; toundra, garrigue','ok'),
 'AmbrosiaSprout':('misc `ambrosia-sprout`','poids 1 ; six biomes de Core','ok'),
 'ColdSnap':('misc `cold-snap`','poids 1 ; 30 j ; 1,5 à 3,5 j ; −20 °C','ok'),
 'CropBlight':('misc `crop-blight`','poids 0,3 ; 30 j','ok'),
 'Eclipse':('monde, ticket 1,5','15 j ; 0,75 à 1,25 j','ok'),
 'FarmAnimalsWanderIn':('misc `farm-animals`','poids 0,4','ok'),
 'Flashstorm':('misc `flashstorm`','poids 0,4 ; 15 j ; 0,075 à 0,1 j','ok'),
 'Aurora':('monde, ticket 1,2','15 j ; 0,125 à 0,35 j','ok'),
 'SolarFlare':('monde, ticket 1,3','15 j ; 0,15 à 0,5 j','ok'),
 'HeatWave':('misc `heat-wave`','poids 1 ; 30 j ; 1,5 à 3,5 j ; +17 °C','ok'),
 'HerdMigration':('misc `herd-migration`','poids 1 ; cinq biomes de Core','ok'),
 'MeteoriteImpact':('misc `meteorite`','poids 0,5','ok'),
 'PsychicDrone':('misc `psychic-drone`','poids 1 ; 15 j ; 0,75 à 1,75 j','ok'),
 'PsychicSoothe':('misc `psychic-soothe`','poids 1 ; 15 j ; 1,5 à 3 j','ok'),
 'RansomDemand':('misc `ransom-demand`','poids 2 ; effet +0,4','ok'),
 'RefugeePodCrash':('misc `refugee-pod`','poids 1,5 ; effet 0','ok'),
 'ResourcePodCrash':('misc `resource-pod`','poids 1','ok'),
 'SelfTame':('misc `self-tame`','poids 1','ok'),
 'ShortCircuit':('misc `short-circuit`','poids 1 ; 8 j','ok'),
 'ThrumboPasses':('misc `thrumbo-passes`','poids 0,7 ; 13 j','ok'),
 'ToxicFallout':('misc `toxic-fallout`','poids 0,12 ; jour 60 ; 90 j ; 2,5 à 10,5 j','ok'),
 'VolcanicWinter':('misc `volcanic-winter`','poids 0,08 ; jour 60 ; 140 j ; 7,5 à 40 j','ok'),
 'WandererJoin':('misc `wanderer-join`','poids 0,4 ; effet −0,4','ok'),
 'WildManWandersIn':('misc `wild-man`','poids 1 ; effet 0','ok'),
 'RaidEnemy':('grande menace `raid`','poids 7,4','ok'),
 'Infestation':('grande menace `infestation`','poids 2,7 ; 400 points ; 20 j','ok'),
 'DeepDrillInfestation':('foreuse (deep-drill-infestation-580)','poids 1','ok'),
 'ManhunterPack':('grande menace `manhunter-pack`','poids 2','ok'),
 'DefoliatorShipPartCrash':('grande menace `defoliator-ship-part`','poids 2 ; 400 points ; 15 j','ok'),
 'PsychicEmanatorShipPartCrash':('grande menace `psychic-ship-part`','poids 2 ; 400 points ; 15 j','ok'),
 'AnimalInsanityMass':('grande menace `mass-animal-insanity`','poids 1,3 ; 1 j','ok'),
 'AnimalInsanitySingle':('petite menace (cassandra-small)','poids 5 ; 2 j','ok'),
 'Disease_Flu':('maladies humaines (flu-incidents)','premier contrôle jour 9 (Phoebe 12) ; MTB par biome','ok'),
 'Disease_Malaria':('maladies humaines (flu-incidents)','poids par biome (biome-disease-facts-256)','ok'),
 'Disease_Plague':('maladies humaines (flu-incidents)','poids par biome (biome-disease-facts-256)','ok'),
 'Disease_SleepingSickness':('maladies humaines (flu-incidents)','poids par biome (biome-disease-facts-256)','ok'),
 'Disease_GutWorms':('maladies humaines (flu-incidents)','poids par biome (biome-disease-facts-256)','ok'),
 'Disease_MuscleParasites':('maladies humaines (flu-incidents)','poids par biome (biome-disease-facts-256)','ok'),
 'Disease_OrganDecay':('maladies humaines (flu-incidents)','poids par biome (biome-disease-facts-256)','ok'),
 'Disease_FibrousMechanites':('maladies humaines (flu-incidents)','poids par biome (biome-disease-facts-256)','ok'),
 'Disease_SensoryMechanites':('maladies humaines (flu-incidents)','poids par biome (biome-disease-facts-256)','ok'),
 'Disease_AnimalFlu':('maladies animales (flu-incidents)','contrôle propre','ok'),
 'Disease_AnimalPlague':('maladies animales (flu-incidents)','contrôle propre','ok'),
 'ShipChunkDrop':('ship-chunk-drop (597)','poids 3','ok'),
 'OrbitalTraderArrival':('commerce orbital (orbital-*)','poids 3','ok'),
 'TraderCaravanArrival':('caravanes marchandes (trader-caravans-332)','poids 4','ok'),
 'VisitorGroup':('visiteurs (visitors)','poids 4','ok'),
 'TravelerGroup':('voyageurs (visitors)','poids 4','ok'),
 'RaidFriendly':('aide alliée (assist-incidents-482)','15 par an','ok'),
 'StrangerInBlackJoin':('stranger-in-black (598)','délai 18 ticks ; 60 j ; 3 colons','ok'),
 'GameEndedWanderersJoin':('game-ender-627 (627)','choix après 2 040 ticks ; trois vagabonds ; 5 j de répit','adapt'),
 'GiveQuest_Random':('quêtes naturelles (natural-quests-446)','jour 2','ok'),
 'GiveQuest_EndGame_ShipEscape':('quête « Offre de voyage »','poids 0','ok'),
 'Ambush':('caravane `ambush`','MTB par biome','ok'),
 'ManhunterAmbush':('caravane `manhunter-ambush`','MTB par biome','ok'),
 'CaravanMeeting':('caravane `meeting`','MTB par biome','ok'),
 'CaravanDemand':('caravane `demand`','MTB par biome','ok'),
}
CONDITIONS={
 'ClimateCycle':('absent','condition posée seulement par la partie de scénario `PermanentGameCondition` ; Elsewhere n’a pas d’éditeur de scénario','absent'),
 'ColdSnap':('cold-snap.ts','−20 °C, transition 1 200 ticks','ok'),
 'Eclipse':('eclipse.ts','lumière et production solaire réduites','ok'),
 'HeatWave':('heatwave.ts','+17 °C','ok'),
 'PsychicDrone':('psychic-state-350.ts','humeur selon le sexe et le niveau','ok'),
 'PsychicSoothe':('psychic-state-350.ts','+ humeur','ok'),
 'SolarFlare':('cassandra-world.ts','coupure du courant','ok'),
 'ToxicFallout':('toxic-fallout-state-294.ts','retombées toxiques','ok'),
 'VolcanicWinter':('volcanic-winter-state-310.ts','−7 °C, ciel sombre','ok'),
 'Flashstorm':('flashstorm.ts','éclairs sur une zone','ok'),
 'Aurora':('misc-incidents-305.ts','humeur +14','ok'),
 'PsychicDroner':('psychic-emanation-350.ts (fragment à émission psychique)','onde « Émetteur psychique », animaux proches enragés','ok'),
 'Planetkiller':('absent','posée seulement par la partie de scénario `GameCondition_Planetkiller` (fin de partie programmée)','absent'),
}
OBJECTS={
 'Settlement':('worldFactions.settlements','présent','ok'),
 'Caravan':('groupes du monde (worldGroups)','présent','ok'),
 'Camp':('carte « camp » de worldMaps','présent','ok'),
 'AbandonedCamp':('worldMaps.retired, marqueur `retiredCamps` (30 j)','présent sous un autre nom','ok'),
 'AbandonedSettlement':('worldMaps.retired : la case reste occupée','aucun marqueur visible','absent'),
 'DestroyedSettlement':('world-destroyed-settlement-263','présent','ok'),
 'AttackedNonPlayerCaravan':('carte « champ de bataille » (caravan-battlefield-*-261)','présent sous un autre nom','ok'),
 'Ambush':('caravane tombée dans une embuscade','présent (carte temporaire)','ok'),
 'Site':('worldSites263','présent','ok'),
 'PeaceTalks':('peace-talks-producer-293','présent','ok'),
 'EscapeShip':('escape-ship-site-419','présent','ok'),
 'TravellingTransporters':('capsules en vol (transport-409)','présent','ok'),
 'RoutePlannerWaypoint':('src/ui/group-route-planner.ts','présent (interface seulement)','ok'),
 'PocketMap':('absent','sert aux cartes de poche d’Anomaly','absent'),
 'Debug_Arena':('absent','objet de débogage','absent'),
}

def text(e,tag):
    v=e.findtext(tag);return v if v is not None else ''
def incidents():
    rows={}
    parents={}
    for f in sorted(glob.glob(CORE+'Storyteller/Incidents_*.xml')):
        for d in ET.parse(f).getroot().findall('IncidentDef'):
            dur=d.find('durationDays');dd=''
            if dur is not None:dd=(dur.text or '').strip() or (text(dur,'min')+'~'+text(dur,'max'))
            row={'category':text(d,'category'),'baseChance':text(d,'baseChance'),'earliestDay':text(d,'earliestDay'),'minRefireDays':text(d,'minRefireDays'),'durationDays':dd,'minThreatPoints':text(d,'minThreatPoints')}
            if d.get('Name'):parents[d.get('Name')]=(d.get('ParentName'),row)
            if d.findtext('defName')and not d.get('Abstract'):rows[d.findtext('defName')]=(d.get('ParentName'),row)
    out={}
    for name,(parent,row) in rows.items():
        r=dict(row);p=parent
        while p in parents:
            for k,v in parents[p][1].items():
                if not r.get(k):r[k]=v
            p=parents[p][0]
        out[name]=r
    return out
def conditions():
    names=[]
    for f in glob.glob(CORE+'GameConditionDefs/*.xml')+glob.glob(CORE+'ThingDefs_Buildings/Buildings_Exotic.xml'):
        names+= [d.findtext('defName') for d in ET.parse(f).getroot().findall('GameConditionDef')]
    return sorted(set(n for n in names if n))
def objects():
    names=[]
    for f in glob.glob(CORE+'WorldObjectDefs/*.xml'):
        names+= [d.findtext('defName') for d in ET.parse(f).getroot().findall('WorldObjectDef')]
    for f in glob.glob(CORE+'Storyteller/Incidents_Caravan_All.xml'):
        names+= [d.findtext('defName') for d in ET.parse(f).getroot().findall('WorldObjectDef')]
    return sorted(set(n for n in names if n))
def line(cells):return '| '+' | '.join(c.replace('|','/') for c in cells)+' |'
core=incidents()
print('## Incidents\n');print(line(['IncidentDef','Catégorie','Poids','Jour min.','Délai min. (j)','Durée (j)','Pts min.','Elsewhere','Valeurs d’Elsewhere','Statut']));print(line(['---']*10))
missing=[]
for name in sorted(core):
    r=core[name];e=INCIDENTS.get(name)
    if not e:missing.append(name);e=('?','?','absent')
    print(line([name,r['category'],r['baseChance'] or '·',r['earliestDay'] or '·',r['minRefireDays'] or '·',r['durationDays'] or '·',r['minThreatPoints'] or '·',e[0],e[1],STATUS[e[2]]]))
print('\n## Conditions de jeu\n');print(line(['GameConditionDef','Elsewhere','Valeurs','Statut']));print(line(['---']*4))
for name in conditions():
    e=CONDITIONS.get(name) or ('?','?','absent')
    if name not in CONDITIONS:missing.append('condition '+name)
    print(line([name,e[0],e[1],STATUS[e[2]]]))
print('\n## Objets du monde\n');print(line(['WorldObjectDef','Elsewhere','Remarque','Statut']));print(line(['---']*4))
for name in objects():
    e=OBJECTS.get(name) or ('?','?','absent')
    if name not in OBJECTS:missing.append('objet '+name)
    print(line([name,e[0],e[1],STATUS[e[2]]]))
if missing:
    print('\nNON CLASSÉS : '+', '.join(missing),file=sys.stderr);sys.exit(1)
