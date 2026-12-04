package mmo.interfaces.bossseason
{
   import flash.display.DisplayObject;

   /**
    * LATER. The later interfaces' IBossSeason (the 黑翼排行 season of the 道馆 bosses, its 队伍部署), as
    * far as 黑翼社's 雷霆挑战 and 万钧挑战 (activity131128) ask it: their main panels put its season
    * icon on themselves and give it their 队伍部署 button. LaterServices hands out LaterBossSeason.
    */
   public interface IBossSeason
   {
      function addIcon(container:DisplayObject, x:int, y:int):void;
      /** x, y: where the 队伍部署 panel opens (四大灵兽's panels give them). */
      function registerDeployButton(button:DisplayObject, x:int = 0, y:int = 0):void;
   }
}
