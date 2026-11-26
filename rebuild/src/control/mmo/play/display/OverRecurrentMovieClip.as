package mmo.play.display
{
   import flash.display.MovieClip;

   /** REVIVAL. The later play.swf's OverRecurrentMovieClip: a frame past the last comes round again. */
   public class OverRecurrentMovieClip extends MovieClip
   {
      override public function gotoAndStop(frame:Object, scene:String = null):void
      {
         var f:int = int(frame) % totalFrames;
         super.gotoAndStop(f == 0 ? totalFrames : f, scene);
      }
   }
}
