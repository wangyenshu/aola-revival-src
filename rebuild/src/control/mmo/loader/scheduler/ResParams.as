package mmo.loader.scheduler
{
   /**
    * LATER: the later loader's description of a file to load and the class to make of it
    * (ResParams.createTemp(url, callback, clsName)), which 黑翼社's 天煞挑战 (activity131031/
    * skybreakchallenge) hands to ResScheduler.getRes for its films; that panel's ResScheduler is
    * renamed ResLater (tools/abc_rename.py in build/all.sh), which loads it with the 2013 loader.
    */
   public class ResParams
   {
      public var url:String;
      public var callback:Function;
      public var clsName:String;

      public function ResParams(url:String, callback:Function, clsName:String)
      {
         super();
         this.url = url;
         this.callback = callback;
         this.clsName = clsName;
      }

      public static function createTemp(url:String, callback:Function, clsName:String = null):ResParams
      {
         return new ResParams(url, callback, clsName);
      }
   }
}
