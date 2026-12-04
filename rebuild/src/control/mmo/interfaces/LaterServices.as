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

   /**
    * REVIVAL. The 2013 ServiceContainer for later panels that ask it for a service of a later
    * interface its configuration lacks (getService throws "无法找到Service"): the build renames
    * ServiceContainer to LaterServices in those panels (天启七星's, activity140704 … 140926), and
    * this hands out the revival's own for those interfaces (IPetBattleEffDataService:
    * LaterPetBattleEff; IBuffCache: LaterBuffCache, 白皇挑战's; IBossSeason, ICorpsService and
    * ICorpsPanelService: LaterBossSeason and LaterCorps, 雷霆挑战's and 万钧挑战's through LaterHub;
    * IPetRingFunctionPermit: LaterFunctionPermit, 永夜三巨头's; LaterNotifyService, for the later INotifyService
    * renamed LaterNotify in 炼狱战狮's panel; LaterShareService, for the later IShareService renamed
    * LaterShare in 究极天天's; IDailyQueue: LaterDailyQueue, its later getCommandData for 伊乐's 六龙试炼) and the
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
         return null;
      }

      public static function get instance():ServiceContainer
      {
         return ServiceContainer.instance;
      }

      public static function getService(value:*, params:Object = null):*
      {
         var s:* = own(value);
         return s != null ? s : ServiceContainer.getService(value, params);
      }

      public static function tryGetService(value:*, callback:Function = null, thisObj:* = null, params:Object = null):*
      {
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
