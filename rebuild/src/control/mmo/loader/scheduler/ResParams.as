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

      /**
       * The later create: a file only (its classes into the domain), the callback given what was loaded
       * (大战星空间's floors' pictures, fightxspace/fightxspacesceneres); the domain is the 2013 loader's.
       */
      public static function create(url:String, callback:Function, domain:* = null):ResParams
      {
         return new ResParams(url, callback, null);
      }
   }
}
