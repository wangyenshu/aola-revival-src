package mmo.common.movieplayer
{
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.callback.FunCallInfo;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;

   /**
    * REVIVAL. The later common library's MovieHelper (the activities of 2014 play their films with it:
    * 帝夜奇纳, 熊猫博士的祈愿, 辉刃艾恩): a film loaded and shown, its 上一页 / 下一页 / 关闭 buttons,
    * the call when it ends or is closed.
    */
   public class MovieHelper
   {
      public static function playMovie(fileUrl:String, clsName:String, callBack:FunCallInfo = null, autoClose:Boolean = true, needChangeLayer:Boolean = true):void
      {
         SimpleCustomLoader.loadSingleResource(fileUrl, clsName, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(movie:MovieClip):void
         {
            var done:Boolean = false;
            var end:Function = function():void
            {
               if (done) return;
               done = true;
               movie.removeEventListener(MouseEvent.CLICK, onClick);
               movie.stop();
               ModalDialogManager.getInstance().removeModalDialog(movie);
               if (callBack != null) callBack.invoke();
            };
            var onClick:Function = function(e:MouseEvent):void
            {
               switch (e.target.name)
               {
                  case "btnprev":
                  case "btnPrev":
                     movie.gotoAndPlay(movie.currentFrame - 1);
                     break;
                  case "btnnext":
                  case "btnNext":
                     movie.gotoAndPlay(movie.currentFrame + 1);
                     break;
                  case "btnclose":
                  case "btnClose":
                     end();
               }
            };
            movie.addEventListener(MouseEvent.CLICK, onClick);
            if (autoClose) movie.addFrameScript(movie.totalFrames - 1, end);
            ModalDialogManager.getInstance().addModalDialog(movie, AlignType.NONE, PanelEffect.NONE, true, 0, 0, needChangeLayer);
         });
      }
   }
}
