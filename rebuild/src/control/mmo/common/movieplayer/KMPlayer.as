package mmo.common.movieplayer
{
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;

   /**
    * REBUILT (a later library class the 2013 files lack): a film of pages over the game, as 乐乐快跑's
    * 剧情 (activity130912/lelerun/fristclickmc) is shown: btnnext plays on to its next stop, btnback
    * goes back to the page before, btnclose (or btnnext on the last page) closes it.
    */
   public class KMPlayer
   {
      private var mc:MovieClip;
      private var pages:Array = [];

      public function KMPlayer(mc:MovieClip)
      {
         this.mc = mc;
      }

      public function open(modal:Boolean = true):void
      {
         if (mc == null) return;
         mc.gotoAndStop(1);
         mc.addEventListener(MouseEvent.CLICK, onClick);
         ModalDialogManager.getInstance().addModalDialog(mc, 4, 0, modal);
      }

      private function onClick(e:MouseEvent):void
      {
         var name:String = e.target ? String(e.target.name) : "";
         if (name == "btnnext")
         {
            if (mc.currentFrame >= mc.totalFrames) return close();
            pages.push(mc.currentFrame);
            mc.play();
         }
         else if (name == "btnback")
         {
            if (pages.length) mc.gotoAndStop(int(pages.pop()));
         }
         else if (name == "btnclose") close();
      }

      private function close():void
      {
         mc.removeEventListener(MouseEvent.CLICK, onClick);
         mc.stop();
         ModalDialogManager.getInstance().removeModalDialog(mc);
      }
   }
}
