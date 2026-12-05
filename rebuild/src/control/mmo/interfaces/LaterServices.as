package mmo.interfaces
{
   import mmo.interfaces.buff.IBuffCache;
   import mmo.interfaces.buff.LaterBuffCache;
   import mmo.interfaces.bossseason.IBossSeason;
   import mmo.interfaces.bossseason.LaterBossSeason;
   import mmo.interfaces.corps.ICorpsPanelService;
   import mmo.interfaces.corps.ICorpsService;
   import mmo.interfaces.corps.LaterCorps;
   import mmo.interfaces.dailyqueue.IDailyQueue;
   import mmo.interfaces.dailyqueue.LaterDailyQueue;
   import mmo.interfaces.material.IMaterialService;
   import mmo.interfaces.notify.LaterNotify;
   import mmo.interfaces.notify.LaterNotifyService;
   import mmo.interfaces.pet.data.IPetBattleEffDataService;
   import mmo.interfaces.pet.data.LaterPetBattleEff;
   import mmo.interfaces.pet.fight.IPetRingFunctionPermit;
   import mmo.interfaces.pet.fight.LaterFunctionPermit;
   import mmo.interfaces.share.LaterShare;
   import mmo.interfaces.share.LaterShareService;
   import flash.utils.getQualifiedClassName;
   import mmo.interfaces.herotower.IHeroTowerService;
   import mmo.interfaces.battletower.IBattleTowerService;
   import mmo.interfaces.pet.petpackage.IPetPackageService;
   import mmo.interfaces.alliance.alliance.service.IAllianceService;
   import mmo.interfaces.alliance.occupation.service.IAllianceOccupationService;
   import mmo.revival.alliance.LaterAlliance;
   import mmo.revival.alliance.LaterAllianceOccupation;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.loader.scheduler.ResScheduler;

   /**
    * REVIVAL. The 2013 ServiceContainer for later panels that ask it for a service of a later
    * interface its configuration lacks (getService throws "无法找到Service"): the build renames
    * ServiceContainer to LaterServices in those panels (天启七星's, activity140704 … 140926), and
    * this hands out the revival's own for those interfaces (IPetBattleEffDataService:
    * LaterPetBattleEff; IBuffCache: LaterBuffCache, 白皇挑战's; IBossSeason, ICorpsService and
    * ICorpsPanelService: LaterBossSeason and LaterCorps, 雷霆挑战's and 万钧挑战's through LaterHub;
    * IPetRingFunctionPermit: LaterFunctionPermit, 永夜三巨头's; LaterNotifyService, for the later INotifyService
    * renamed LaterNotify in 炼狱战狮's panel; LaterShareService, for the later IShareService renamed
    * LaterShare in 究极天天's; IDailyQueue: LaterDailyQueue, its later getCommandData for 伊乐's 六龙试炼;
    * IAllianceService and IAllianceOccupationService: LaterAlliance and LaterAllianceOccupation, 光翼联盟's) and the
    * 2013 container's for every other.
    */
   public class LaterServices
   {
      private static function own(value:*):*
      {
         if (value === IPetBattleEffDataService || value == "PetBattleEffDataService") return LaterPetBattleEff.instance;
         if (value === IBuffCache) return LaterBuffCache.instance;
         if (value === IBossSeason) return LaterBossSeason.instance;
         if (value === ICorpsService || value === ICorpsPanelService) return LaterCorps.instance;
         if (value === IPetRingFunctionPermit) return LaterFunctionPermit.instance;
         if (value === LaterNotify) return LaterNotifyService.instance;
         if (value === LaterShare) return LaterShareService.instance;
         if (value === IDailyQueue) return LaterDailyQueue.instance;
         if (value === IAllianceService) return LaterAlliance.instance;
         if (value === IAllianceOccupationService) return LaterAllianceOccupation.instance;
         return null;
      }

      /** Later services of a module of their own: interface -> [module, class, a file loaded before it]. */
      private static const MODULES:Object = {
         "mmo.interfaces.herotower::IHeroTowerService": ["herotower/herotowerservice", "mmo.herotower.HeroTowerService"],
         "mmo.interfaces.battletower::IBattleTowerService": ["battletower/battletowerservice", "mmo.battletower.BattleTowerService"],
         "mmo.interfaces.weapontower::IWeaponTowerService": ["weapontower/weapontowerservice", "mmo.weapontower.WeaponTowerService"],
         // 王者之塔 (October 2013): its floor's bar and the 霜炎法神's name plate are kingtower/sceners/fastscener's
         // (FastKingTowerUI, FastKingTowerPetNameView, of 10 October 2013), which the service makes by name: loaded first.
         "mmo.interfaces.kingtower::IKingTowerService": ["kingtower/kingtowerservice", "mmo.kingtower.service.KingTowerService", "kingtower/sceners/fastscener"]
      };
      private static var modules:Object = {};

      private static function moduleOf(value:*):Array
      {
         if (!(value is Class)) return null;
         return MODULES[getQualifiedClassName(value)] as Array;
      }

      public static function get instance():ServiceContainer
      {
         return ServiceContainer.instance;
      }

      public static function getService(value:*, params:Object = null):*
      {
         var m:Array = moduleOf(value);
         if (m != null) return modules[m[0]];
         if (value === IPetPackageService) return ServiceContainer.getService("PetPackage", params);
         var s:* = own(value);
         return s != null ? s : ServiceContainer.getService(value, params);
      }

      public static function tryGetService(value:*, callback:Function = null, thisObj:* = null, params:Object = null):*
      {
         var m:Array = moduleOf(value);
         if (m != null)
         {
            if (modules[m[0]] != null)
            {
               if (callback != null) callback.apply(thisObj, [modules[m[0]], params]);
               return modules[m[0]];
            }
            var load:Function = function(... _):void
            {
               SimpleCustomLoader.loadSingleResource(m[0], m[1], LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(svc:*):void
               {
                  modules[m[0]] = svc;
                  if (callback != null) callback.apply(thisObj, [svc, params]);
               });
            };
            // A file of the module's pictures first (its classes into the domain), when it has one.
            if (m.length > 2) ResScheduler.getResource(m[2], load, "", load);
            else load();
            return null;
         }
         if (value === IPetPackageService) return ServiceContainer.tryGetService("PetPackage", callback, thisObj, params);
         var s:* = own(value);
         if (s == null) return ServiceContainer.tryGetService(value, callback, thisObj, params);
         if (callback != null) callback.apply(thisObj, [s, params]);
         return s;
      }

      public static function getMaterialService(type:int):IMaterialService
      {
         return ServiceContainer.getMaterialService(type);
      }
   }
}
