package mmo.interfaces.buff
{
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;

   /**
    * REVIVAL. IBuffCache for the later panels: the 战斗祝福 bought with 星钻 of 2014 are not in this
    * world, so there is none to show (the view stays empty; none open, none left).
    */
   public class LaterBuffCache implements IBuffCache
   {
      private static var _instance:LaterBuffCache;

      public static function get instance():LaterBuffCache
      {
         if (_instance == null) _instance = new LaterBuffCache();
         return _instance;
      }

      public function initBuffView(container:Sprite):void
      {
      }

      public function addBuffView(container:DisplayObjectContainer, a:int, x:int, y:int, scale:Number = 1):void
      {
      }

      public function isBuffOpen():Boolean
      {
         return false;
      }

      public function hasBuffRemain():Boolean
      {
         return false;
      }

      public function get buffRemain():int
      {
         return 0;
      }
   }
}
