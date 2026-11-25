package mmo.common.utils.tips
{
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;

   /**
    * REVIVAL. The 2013 TipsManager for the later panels that also ask its addMaterialTips (the tips of
    * the 道具 a panel shows, by their names: 贝克多芬's of 2013, activity130627/beethoven/mainpanel);
    * their calls to TipsManager come here (rebuild/build/all.sh renames the class in them). The
    * other methods go to TipsManager; addMaterialTips adds nothing.
    */
   public class LaterTipsMgr
   {
      private static var one:LaterTipsMgr;

      public static function getInstance():LaterTipsMgr
      {
         if (one == null) one = new LaterTipsMgr();
         return one;
      }

      public function addTips(o:InteractiveObject, text:String, ...rest):void
      {
         TipsManager.getInstance().addTips.apply(null, [o, text].concat(rest));
      }

      public function removeTips(o:InteractiveObject):void
      {
         TipsManager.getInstance().removeTips(o);
      }

      public function addComplexTips(o:InteractiveObject, a:String, b:String, ...rest):*
      {
         return TipsManager.getInstance().addComplexTips.apply(null, [o, a, b].concat(rest));
      }

      public function addSpecialTips(o:InteractiveObject, data:Object, kind:int, ...rest):void
      {
         TipsManager.getInstance().addSpecialTips.apply(null, [o, data, kind].concat(rest));
      }

      public function addMaterialTips(o:DisplayObjectContainer, b:Boolean = false, ...rest):void
      {
      }
   }
}
