package mmo.common.movieplayer
{
   import flash.display.MovieClip;
   import flash.events.Event;
   import flash.system.ApplicationDomain;
   import mmo.interfaces.callback.FunCallInfo;
   import mmo.loader.SimpleCLLoader;
   import mmo.loader.SimpleCLParam;
   import mmo.loader.common.datastructures.ResourceObject;

   /**
    * REVIVAL. The later common library's MovieMaster: a film loaded and played by the KMPlayer, the
    * call when it is taken away (斗士豪达, 球球小黑, 夏洛克).
    */
   public class MovieMaster
   {
      public static function loadShowMovie(res:ResourceObject, endCall:FunCallInfo):void
      {
         SimpleCLLoader.loadSingleRes(SimpleCLParam.create(res.resPath, res.clsName, function(mc:MovieClip, domain:ApplicationDomain = null):void
         {
            showMovie(mc, endCall);
         }));
      }

      public static function showMovie(mc:MovieClip, endCall:FunCallInfo):void
      {
         if (endCall != null)
         {
            var onRemove:Function = function(e:Event):void
            {
               mc.removeEventListener(Event.REMOVED_FROM_STAGE, onRemove);
               endCall.invoke();
            };
            mc.addEventListener(Event.REMOVED_FROM_STAGE, onRemove);
         }
         new KMPlayer(mc).open(true);
      }
   }
}
