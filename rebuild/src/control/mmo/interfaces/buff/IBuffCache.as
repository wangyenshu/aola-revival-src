package mmo.interfaces.buff
{
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;

   /**
    * LATER. The later interfaces' IBuffCache (the player's 战斗祝福 shown on a panel), as far as the
    * panels of this world ask it: 白皇挑战's and the 究极 activities' panels of 2014 (activity140808,
    * activity140822) add its view to themselves. LaterServices hands out LaterBuffCache for it.
    */
   public interface IBuffCache
   {
      function initBuffView(container:Sprite):void;
      function addBuffView(container:DisplayObjectContainer, a:int, x:int, y:int, scale:Number = 1):void;
      function isBuffOpen():Boolean;
      function hasBuffRemain():Boolean;
      function get buffRemain():int;
   }
}
