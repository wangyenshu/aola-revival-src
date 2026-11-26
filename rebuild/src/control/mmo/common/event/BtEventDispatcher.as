package mmo.common.event
{
   /**
    * REVIVAL (aola-revival). The later common library's BtEventDispatcher, which the 2013 one
    * lacks; 酷跑星世界 (game/parkour, 2015) extends it (ParkourUserData, ParkourPageComponent), and
    * 暗影匣's panel (activity140424/shadowbox) uses it; play.swf has it too (this copy).
    * An EventDispatcher that remembers its listeners (AbstractBtEventDispatcher), so destroy() can take
    * them all away.
    * Lives in the game SWF (the main application domain: the first definition loaded wins).
    */
   public class BtEventDispatcher extends AbstractBtEventDispatcher
   {
      public function BtEventDispatcher()
      {
         super();
      }

      public function removeEventListeners(type:String):void
      {
         var list:Vector.<Function> = functions[type] as Vector.<Function>;
         if (list == null) return;
         for (var i:int = list.length - 1; i >= 0; i--) removeEventListener(type, list[i]);
      }

      public function removeAllEventListeners():void
      {
         var types:Array = [];
         for (var t:String in functions) types.push(t);
         for each (t in types) removeEventListeners(t);
      }

      public function destroy():void
      {
         removeAllEventListeners();
         onDestroy();
      }

      protected function onDestroy():void
      {
      }
   }
}
