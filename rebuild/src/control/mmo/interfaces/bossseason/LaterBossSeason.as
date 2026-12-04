package mmo.interfaces.bossseason
{
   import flash.display.DisplayObject;

   /**
    * REVIVAL. IBossSeason for the panels of November 2013: the bosses' season and its 队伍部署 (the
    * later 兵团's) are not in this world: no icon, and the 队伍部署 button is taken away.
    */
   public class LaterBossSeason implements IBossSeason
   {
      private static var _instance:LaterBossSeason;

      public static function get instance():LaterBossSeason
      {
         if (_instance == null) _instance = new LaterBossSeason();
         return _instance;
      }

      public function addIcon(container:DisplayObject, x:int, y:int):void
      {
      }

      public function registerDeployButton(button:DisplayObject, x:int = 0, y:int = 0):void
      {
         if (button != null) button.visible = false;
      }
   }
}
