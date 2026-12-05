package mmo.common.movieplayer
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;

   /**
    * REBUILT (a later library class the 2013 files lack): a film of pages over the game, as 乐乐快跑's
    * 剧情 (activity130912/lelerun/fristclickmc) is shown: btnnext plays on to its next stop, btnback
    * goes back to the page before, btnclose (or btnnext on the last page) closes it. A film with
    * none of those buttons at its start (球球小黑's 准备开始 before its game) plays to its end and closes; a film of
    * pages whose end is an empty frame (勇者之路's 领主 films) closes there.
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
         mc.addEventListener(MouseEvent.CLICK, onClick);
         if (hasButton(mc, 3))
         {
            mc.gotoAndStop(1);
            mc.addEventListener(Event.ENTER_FRAME, onPagedFrame);
         }
         else
         {
            mc.gotoAndPlay(1);
            mc.addEventListener(Event.ENTER_FRAME, onFrame);
         }
         ModalDialogManager.getInstance().addModalDialog(mc, 4, 0, modal);
      }

      private static const BUTTONS:Array = ["btnnext", "btnclose", "btnClose", "btnback"];

      private static function hasButton(d:DisplayObject, depth:int):Boolean
      {
         if (d == null) return false;
         if (BUTTONS.indexOf(d.name) != -1) return true;
         var c:DisplayObjectContainer = d as DisplayObjectContainer;
         if (c == null || depth <= 0) return false;
         for (var i:int = 0; i < c.numChildren; i++) if (hasButton(c.getChildAt(i), depth - 1)) return true;
         return false;
      }

      /**
       * 勇者之路's 领主 films (activity140313/wayofwarrior/bossopenmovieres) end on an empty frame after their last
       * page, which its 下一页 plays into: an end without a button closes the film.
       */
      private function onPagedFrame(e:Event):void
      {
         if (mc.currentFrame >= mc.totalFrames && !hasButton(mc, 3)) close();
      }

      private function onFrame(e:Event):void
      {
         if (mc.currentFrame >= mc.totalFrames) close();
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
         mc.removeEventListener(Event.ENTER_FRAME, onFrame);
         mc.removeEventListener(Event.ENTER_FRAME, onPagedFrame);
         mc.stop();
         ModalDialogManager.getInstance().removeModalDialog(mc);
      }
   }
}
