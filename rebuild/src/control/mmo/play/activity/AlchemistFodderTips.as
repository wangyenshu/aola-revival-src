package mmo.play.activity
{
   import flash.display.InteractiveObject;
   import mmo.interfaces.alliance.occupation.AllianceOccupationType;
   import mmo.interfaces.alliance.occupation.proxy.IAlchemistProxy;
   import mmo.revival.alliance.LaterAllianceOccupation;

   /**
    * REVIVAL. The later play.swf's AlchemistFodderTips (lost): the tips of a 炼金 material on its picture (光翼联盟's
    * 炼金师公会: Alchemist_FodderView, the 炼金图鉴's), given by the 公会's own proxy (IAlchemistProxy.addFodderTips:
    * its name, stars and words). The tips' place by the mouse: Alchemist_TipsManager's own (9, 9). RECONSTRUCTED.
    */
   public class AlchemistFodderTips
   {
      private static function proxy():IAlchemistProxy
      {
         return LaterAllianceOccupation.instance.getOccupationProxy(AllianceOccupationType.Alchemist) as IAlchemistProxy;
      }

      public static function addTips(target:InteractiveObject, fodderId:int, dx:int = 9, dy:int = 9):void
      {
         var p:IAlchemistProxy = proxy();
         if (p != null && target != null) p.addFodderTips(target, fodderId, dx, dy);
      }

      public static function removeTips(target:InteractiveObject):void
      {
         var p:IAlchemistProxy = proxy();
         if (p != null && target != null) p.removeFodderTips(target);
      }
   }
}
