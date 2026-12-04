package mmo.play.activity.helper
{
   import flash.display.MovieClip;
   import flash.text.TextField;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.alliance.occupation.data.AllianceOccupationUserData;
   import mmo.interfaces.alliance.occupation.service.IAllianceOccupationService;
   import mmo.revival.alliance.LaterAllianceOccupation;

   /**
    * REVIVAL. The later play.swf's Bedge_Helper (lost): a 公会's badge on its panels (光翼联盟's 训练师 and 炼金师: mcInfo /
    * mcBedge with txtLevel, its picture mcBedgeView (a frame a level), txtExp "熟练度/to the next level" and its bar mcScheduler). The 熟练度 of each level are the
    * server's (alliance.ts GUILD_LEVEL_EXP, RECONSTRUCTED).
    */
   public class Bedge_Helper
   {
      public static const LEVEL_EXP:Array = [0, 1000, 2000, 3000, 4000];
      public static const MAX_LEVEL:int = 5;

      public static function setInfo(mc:MovieClip, type:int):void
      {
         if (mc == null) return;
         var s:IAllianceOccupationService = LaterAllianceOccupation.instance;
         try
         {
            s = ServiceContainer.getService(IAllianceOccupationService) as IAllianceOccupationService;
         }
         catch (e:Error) {}
         var d:AllianceOccupationUserData = s.getMyAllianceOccupationData(type);
         var need:int = d.level < MAX_LEVEL ? int(LEVEL_EXP[d.level]) : 0;
         var lv:TextField = mc.getChildByName("txtLevel") as TextField;
         if (lv != null) lv.text = String(d.level);
         var ex:TextField = mc.getChildByName("txtExp") as TextField;
         if (ex != null) ex.text = need > 0 ? d.exp + "/" + need : String(d.exp);
         var bar:MovieClip = mc.getChildByName("mcScheduler") as MovieClip;
         if (bar != null)
         {
            var f:int = need > 0 ? 1 + int(Math.min(1, d.exp / need) * (bar.totalFrames - 1)) : bar.totalFrames;
            bar.gotoAndStop(f);
         }
         // The badge's picture (mcBedgeView: LV1 … LV5 by frame).
         for each (var name:String in ["mcBedgeView", "mcLevel"])
         {
            var badge:MovieClip = mc.getChildByName(name) as MovieClip;
            if (badge != null) badge.gotoAndStop(Math.max(1, Math.min(badge.totalFrames, d.level)));
         }
      }
   }
}
