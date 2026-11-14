package mmo.buyback.stuff.tabbar
{
   import flash.display.MovieClip;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import mmo.interfaces.IDispose;
   
   public class TabButton extends MovieClip implements IDispose
   {
      
      public static const onSelected:String = "onSelected";
      
      public function TabButton()
      {
         super();
         this.gotoAndStop(1);
         this.mouseChildren = false;
         this.buttonMode = true;
         this.addEventListener(MouseEvent.CLICK,this.onClick);
      }
      
      private function onClick(param1:MouseEvent) : void
      {
         if(this.selected)
         {
            return;
         }
         this.selected = true;
      }
      
      public function get selected() : Boolean
      {
         return this.currentFrame == 2;
      }
      
      public function set selected(param1:Boolean) : void
      {
         if(this.selected == param1)
         {
            return;
         }
         if(param1)
         {
            this.gotoAndStop(2);
            this.dispatchSelectEvent();
         }
         else
         {
            this.gotoAndStop(1);
         }
      }
      
      private function dispatchSelectEvent() : void
      {
         this.dispatchEvent(new Event(onSelected));
      }
      
      public function dispose() : void
      {
         this.removeEventListener(MouseEvent.CLICK,this.onClick);
      }
   }
}

