package mmo.pm.service
{
   import flash.events.EventDispatcher;
   import mmo.interfaces.InitServiceEvent;
   import mmo.interfaces.pet.pm.data.PMCustomData;
   import mmo.interfaces.pet.pm.services.IPMService;
   import mmo.interfaces.pet.pm.operation.IPMOperationData;
   import mmo.interfaces.pet.pm.operation.LaterPMOperationData;
   import mmo.revival.RLog;

   /**
    * REBUILT pet/pmservice (PMService). The January 2013 module is lost and the
    * live one is a later rework on later interfaces. This hands out the 2013
    * PMCustomData (interfaces library): its four maps of rows, PMData by race,
    * PMExp by experience type, PMAttDef by attribute and PMSkill by skill, in
    * the columns of the 2013 PMExcelMap. The rows are the revival's tables
    * (PMTables, tools/gen_pmservice.py from revival/pmdata.json). Panels of the
    * era read names and numbers here, as the 天赋启迪 王者无敌榜 its 亚比's names
    * (customData.pmDataMap.getPM(race).pmName).
    *
    * addPM (the revival's, docs/MODDING.md): a mod's 亚比, known while the
    * page runs.
    */
   public class PMService extends EventDispatcher implements IPMService
   {
      private var _customData:PMCustomData = null;
      /** The PMDataMap's own object: rows added later are found by getPM. */
      private var pmRows:Object = {};
      private static const BOSS_FORMS:Array = [41257, 41248, 41259, 41267,
         // 光龙之子——圣·天伊's partners (activity140109/lightdragonsunyile, LDSYL_Config: 炎·阳, 卡皮特, 明王, 多多罗; 炎王,
         // 帝卡, 斗罗明王, 冰罗皇; their 龙态), named in its battle (myAiNameArr).
         31753, 21776, 31824, 31872, 41754, 41777, 41825, 41873, 51754, 51777, 51825, 51873,
         // 勇士之塔's and 英雄之塔's forms (battletower/battletowerservice, BattleTowerConfig.TOWER_PET_DATA), named on
         // their cards by their species (TowerPetButton: getPM(raceId).pmName).
         330027, 330258, 330341, 330382, 330414, 330548, 330579, 330607, 330712, 330884, 330912, 331008, 331021, 331024,
         331060, 331200, 340051, 340084, 340162, 340180, 340183, 340192, 340230, 340275, 340530, 340577, 340656, 340670,
         340782, 340834, 340899, 341006, 341012, 341120, 341165, 341246, 341403, 341440, 341442, 341664,
         // 无双神兵塔's 亚比 and their 神兵 forms (weapontower/weapontowerservice, WeaponTowerConfig.TOWER_PET_BRIEF_INFO).
         290096, 291202, 291422, 290855, 291434, 291432, 290051, 291575, 291586, 291082, 290704, 290685, 290238, 290903,
         290604, 290931, 301434, 301432, 301575, 301586, 300704, 300685, 300903, 300604, 301422, 300855];
      /** The base numbers of each race (PMTables columns 4–9: 体力 … 速度), for getOperationPM. */
      private var baseStats:Object = {};
      /** The later IPMService's namespace: its getOperationPM is called in it. */
      public namespace later = "mmo.interfaces.pet.pm.services:IPMService";

      public function PMService()
      {
         super();
      }

      public function init():void
      {
         var skills:Object = {};
         var exp:Object = {};
         var att:Object = {};
         try
         {
            for each (var p:Array in PMTables.pms)
            {
               pmRows[p[0]] = PMTables.newPM(p);
               baseStats[p[0]] = [int(p[4]), int(p[5]), int(p[6]), int(p[7]), int(p[8]), int(p[9])];
            }
            for each (var s:Array in PMTables.skills) skills[s[0]] = PMTables.newSkill(s);
            for (var t:String in PMTables.exp) exp[t] = PMTables.newExp(PMTables.exp[t] as Array);
            for (var a:String in PMTables.attDef) att[a] = PMTables.newAttDef(PMTables.attDef[a] as Array);
         }
         catch (e:Error) { RLog.error("PMService tables", e); }
         // Boss forms panels name by variant * 10000 + species (施瓦辛格's helpers 41257, 41248, 41259,
         // 41267: activity121101/schwarzenegger; 圣·天伊's partners): the rows of their species.
         for each (var v:int in BOSS_FORMS)
         {
            var base:Object = pmRows[String(v % 10000)];
            if (base != null && pmRows[String(v)] == null) pmRows[String(v)] = base;
         }
         _customData = new PMCustomData();
         _customData.initData(pmRows, exp, att, skills);
         dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited, {}));
      }

      public function get customData():PMCustomData
      {
         return _customData;
      }

      /**
       * The later IPMService.getOperationPM (天启七星's 能量强化 panels: getRecommendAbility): the
       * revival's LaterPMOperationData from the race's base numbers.
       */
      later function getOperationPM(race:int):IPMOperationData
      {
         return new LaterPMOperationData(baseStats[String(race)] as Array, race);
      }

      /**
       * The revival's: a mod's 亚比 (race 900001–999999), so the panels that ask
       * here find its name, attributes, stats and skills while its mod runs.
       * stats: [hp, attack, defence, special attack, special defence, speed];
       * learn: [[level, skill], …].
       */
      public function addPM(race:int, name:String, attr1:int, attr2:int, stats:Array, learn:Array, expType:String = "2"):void
      {
         if (race < 900001 || race > 999999) return;
         var r:Array = [];
         for (var i:int = 0; i < PMTables.PM_COLUMNS; i++) r.push("");
         r[0] = String(race);
         r[1] = name;
         for (i = 0; i < 6; i++) r[4 + i] = String(stats && i < stats.length ? int(stats[i]) : 0);
         for (i = 0; i < 6; i++) r[10 + i] = "0";
         r[16] = String(attr1);
         r[17] = String(attr2);
         r[20] = "0";
         r[21] = expType || "2";
         r[24] = r[25] = "NA";
         r[26] = "0-" + race;
         var parts:Array = [];
         for each (var l:Array in learn || []) if (l != null && l.length > 1) parts.push(int(l[0]) + "-" + int(l[1]));
         r[29] = parts.join("#");
         pmRows[r[0]] = PMTables.newPM(r);
         baseStats[r[0]] = stats ? stats.slice(0, 6) : [];
      }
   }
}
