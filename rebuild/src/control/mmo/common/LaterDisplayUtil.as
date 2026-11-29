package mmo.common
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;

   /**
    * LATER: the later DisplayUtil as far as 圣域大乱斗's board (activity140530 holymelee_richman) asks it,
    * whose code names this class instead (tools/abc_rename.py, build/all.sh): the January 2013
    * DisplayUtil's alignDisplay and applyGray, and clearChildren, which the 2013 class lacks.
    */
   public class LaterDisplayUtil
   {
      public static function alignDisplay(d:DisplayObject, to:DisplayObject, align:String, inner:Boolean = false):void
      {
         DisplayUtil.alignDisplay(d, to, align, inner);
      }

      public static function applyGray(d:DisplayObject):void
      {
         DisplayUtil.applyGray(d);
      }

      public static function clearChildren(c:DisplayObjectContainer):void
      {
         if (c == null) return;
         while (c.numChildren > 0) c.removeChildAt(0);
      }
   }
}
