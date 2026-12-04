package mmo.common.display
{
   import flash.display.DisplayObject;
   import flash.events.MouseEvent;

   /**
    * LATER: the later library's DisplayIndexManager, which 卡卡修的超级试炼's panel (activity130207/kkxiu, its copy of
    * October 2013) names and the 2013 libraries lack: it keeps the panel's parts that open over their neighbours when
    * the mouse is on them (its 祝福's 购买/使用 menus, the 兑换) above those neighbours. The later class is lost:
    * RECONSTRUCTED, the part the mouse comes onto brought to the top of its parent.
    */
   public class DisplayIndexManager
   {
      private var parts:Array = [];

      public function DisplayIndexManager()
      {
         super();
      }

      public function register(d:DisplayObject):void
      {
         if (d == null || parts.indexOf(d) >= 0) return;
         parts.push(d);
         d.addEventListener(MouseEvent.ROLL_OVER, onOver);
      }

      public function registerSome(list:Array):void
      {
         for each (var d:DisplayObject in list) register(d);
      }

      public function dispose():void
      {
         for each (var d:DisplayObject in parts) d.removeEventListener(MouseEvent.ROLL_OVER, onOver);
         parts = [];
      }

      private function onOver(e:MouseEvent):void
      {
         var d:DisplayObject = e.currentTarget as DisplayObject;
         if (d == null || d.parent == null) return;
         try { d.parent.setChildIndex(d, d.parent.numChildren - 1); } catch (err:Error) {}
      }
   }
}
