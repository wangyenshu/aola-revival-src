package mmo.play.depth
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.events.Event;

   /**
    * REVIVAL. The later play.swf's DepthManager (lost): a container whose children are kept in order of their feet, the
    * lower on the screen the nearer (亚比训练乐园's dice board, alliance/trainer/richman: new DepthManager(sceneLayer.container)).
    */
   public class DepthManager
   {
      private var container:DisplayObjectContainer;

      public function DepthManager(container:DisplayObjectContainer)
      {
         this.container = container;
         if (container != null) container.addEventListener(Event.ENTER_FRAME, sort);
      }

      private function sort(e:Event):void
      {
         if (container.stage == null)
         {
            container.removeEventListener(Event.ENTER_FRAME, sort);
            return;
         }
         var n:int = container.numChildren;
         var list:Array = [];
         for (var i:int = 0; i < n; i++) list.push(container.getChildAt(i));
         list.sortOn("y", Array.NUMERIC);
         for (var k:int = 0; k < list.length; k++)
         {
            var d:DisplayObject = list[k] as DisplayObject;
            if (container.getChildIndex(d) != k) container.setChildIndex(d, k);
         }
      }
   }
}
