package mmo.revival.alliance
{
   import mmo.common.dialog.NewDialog;
   import mmo.interfaces.alliance.occupation.data.AllianceOccupationUserData;
   import mmo.interfaces.alliance.occupation.proxy.IOccupationProxy;
   import mmo.interfaces.alliance.occupation.service.IAllianceOccupationService;

   /**
    * REVIVAL. The later IAllianceOccupationService of 光翼联盟's two 公会 (训练师公会, 炼金师公会; December 2013), for the
    * 联盟 panel's 公会 page and 个人信息: whether one has joined each (LaterAlliance's LE_13), one's level and 熟练度, and each
    * 公会's panels, their own (LaterTrainerProxy loads alliance/trainer/trainerproxy, LaterAlchemistProxy
    * alliance/alchemist/alchemistproxy).
    */
   public class LaterAllianceOccupation implements IAllianceOccupationService
   {
      public static const instance:LaterAllianceOccupation = new LaterAllianceOccupation();

      private var proxies:Object = {};

      public function hadJoinOccpation(type:int):Boolean
      {
         return LaterAlliance.instance.occupationLevel(type) >= 0;
      }

      public function getMyAllianceOccupationData(type:int):AllianceOccupationUserData
      {
         var d:AllianceOccupationUserData = new AllianceOccupationUserData();
         d.type = type;
         d.level = Math.max(1, LaterAlliance.instance.occupationLevel(type));
         d.exp = LaterAlliance.instance.occupationExp(type);
         return d;
      }

      public function getOccupationProxy(type:int):*
      {
         if (proxies[type] == null) proxies[type] = type == 0 ? new LaterTrainerProxy() : type == 1 ? new LaterAlchemistProxy() : new Soon();
         return proxies[type];
      }

      /** A 公会's level went up (LaterAlliance's LE_13): its film (the proxy's showAddLevelMovie). */
      public function leveledUp(type:int, level:int):void
      {
         var p:* = getOccupationProxy(type);
         if (p is LaterTrainerProxy) LaterTrainerProxy(p).showAddLevelMovie(level);
         else if (p is LaterAlchemistProxy) LaterAlchemistProxy(p).showAddLevelMovie(level);
      }
   }
}

import mmo.common.dialog.NewDialog;
import mmo.interfaces.alliance.occupation.proxy.IOccupationProxy;

class Soon implements IOccupationProxy
{
   public function showInformationPanel():void
   {
      NewDialog.showMessage("这个功能还在修复中哦！");
   }

   public function showIntroducePanel():void
   {
      NewDialog.showMessage("这个功能还在修复中哦！");
   }
}
