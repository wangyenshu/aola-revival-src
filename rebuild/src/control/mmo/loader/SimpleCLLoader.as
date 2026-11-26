package mmo.loader
{
   import flash.system.ApplicationDomain;

   /**
    * LATER: SimpleCustomLoader.loadSingleRes of the later loader, for the later copies of 小游戏
    * that call it (their bytecode names this class instead: tools/abc_rename.py in build/all.sh):
    * the 2013 loader's loadSingleResource with the parameters of a SimpleCLParam; the callback
    * also gets the domain, as the later one gave it.
    */
   public class SimpleCLLoader
   {
      public static function loadSingleRes(p:SimpleCLParam):void
      {
         if (p == null) return;
         var cb:Function = p.callback;
         SimpleCustomLoader.loadSingleResource(p.fileName, p.clsName, p.loadingSpriteType, p.desc, function(o:*):void
         {
            if (cb == null) return;
            if (cb.length >= 2) cb.apply(p.callbackObject, [o, ApplicationDomain.currentDomain]);
            else cb.apply(p.callbackObject, [o]);
         }, null, p.otherFunction);
      }

      /**
       * The 2013 loader's own, for the panels whose every SimpleCustomLoader is renamed to this class
       * (黑翼社's 天怒挑战 and 天煞挑战 load with both).
       */
      public static function loadSingleResource(... a):void
      {
         SimpleCustomLoader.loadSingleResource.apply(null, a);
      }
   }
}
