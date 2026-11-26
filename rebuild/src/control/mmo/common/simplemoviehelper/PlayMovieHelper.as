package mmo.common.simplemoviehelper
{
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import flash.geom.Point;
   import flash.system.ApplicationDomain;
   import mmo.common.AlignType;
   import mmo.common.ProgressFullSprite;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.loader.scheduler.ResLater;
   import mmo.loader.scheduler.ResParams;

   /**
    * REVIVAL. The later common library's PlayMovieHelper (天极鲸's films): a film loaded and played to
    * its end (a click on its 跳过 / 关闭 ends it too), then the call. The later hiding of the other
    * dialogs while it plays is not here.
    */
   public class PlayMovieHelper
   {
      private var _movie:MovieClip;
      private var _callback:Function;

      public function PlayMovieHelper(needHideAllDialog:Boolean = false)
      {
      }

      public function resSchedulerGetResAndPlay(url:String, cls:String, callback:Function = null, grayBackGround:Boolean = true, withLoading:Boolean = true, pos:Point = null):void
      {
         if (withLoading) ProgressFullSprite.show();
         ResLater.getRes(ResParams.createTemp(url, function(mc:MovieClip, d:ApplicationDomain = null):void
         {
            if (withLoading) ProgressFullSprite.close();
            playMovie(mc, callback, grayBackGround, pos);
         }, cls));
      }

      public function getResAndPlay(url:String, cls:String, callback:Function = null, grayBackGround:Boolean = true, application:ApplicationDomain = null, initFunc:Function = null, pos:Point = null):void
      {
         SimpleCustomLoader.loadSingleResource(url, cls, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中，请稍候……", function(mc:MovieClip, d:ApplicationDomain = null):void
         {
            if (initFunc != null) initFunc.apply(null, [mc]);
            playMovie(mc, callback, grayBackGround, pos);
         });
      }

      public function getResAndPlayOnTop(url:String, cls:String, callback:Function = null, grayBackGround:Boolean = true, application:ApplicationDomain = null, initFunc:Function = null, pos:Point = null):void
      {
         getResAndPlay(url, cls, callback, grayBackGround, application, initFunc, pos);
      }

      public function playMovieOnTop(mc:MovieClip, callback:Function = null, pos:Point = null):void
      {
         playMovie(mc, callback, true, pos);
      }

      public function playMovie(content:MovieClip, callback:Function = null, grayBackGround:Boolean = true, pos:Point = null):void
      {
         _callback = callback;
         _movie = content;
         content.gotoAndStop(1);
         content.addEventListener(MouseEvent.CLICK, onClick);
         content.addFrameScript(content.totalFrames - 1, end);
         ModalDialogManager.getInstance().addModalDialogWithChangLayer(content, AlignType.NONE, PanelEffect.NONE, grayBackGround, pos ? pos.x : 0, pos ? pos.y : 0);
         content.gotoAndPlay(1);
      }

      private function onClick(e:MouseEvent):void
      {
         var n:String = String(e.target.name).toLowerCase();
         if (n == "btnclose" || n == "btnskip" || n == "btnjump") end();
      }

      private function end():void
      {
         if (_movie == null) return;
         var mc:MovieClip = _movie;
         _movie = null;
         mc.removeEventListener(MouseEvent.CLICK, onClick);
         mc.stop();
         ModalDialogManager.getInstance().removeModalDialog(mc);
         var f:Function = _callback;
         _callback = null;
         if (f != null) f.apply();
      }
   }
}
