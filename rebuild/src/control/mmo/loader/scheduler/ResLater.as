package mmo.loader.scheduler
{
   import flash.system.ApplicationDomain;
   import flash.utils.getDefinitionByName;
   import mmo.common.ProgressFullSprite;

   /**
    * LATER: ResScheduler.getRes of the later loader (a ResParams: the file, the class, the callback
    * given an object of the class and the domain), done with the 2013 ResScheduler.getResource;
    * the panels that call it name this class instead (tools/abc_rename.py in build/all.sh).
    */
   public class ResLater
   {
      /** The 2013 getResource, for files whose ResScheduler is renamed for their getRes (挑战平台's scene). */
      public static function getResource(... a):void
      {
         ResScheduler.getResource.apply(null, a);
      }

      public static function getRes(p:ResParams):void
      {
         if (p == null) return;
         ResScheduler.getResource(p.url, function(... a):void
         {
            // A file only (ResParams.create): its classes are in; the callback given the files loaded.
            if (p.clsName == null)
            {
               if (p.callback != null) p.callback.length >= 1 ? p.callback([]) : p.callback();
               return;
            }
            var o:* = null;
            try
            {
               if (p.clsName && ApplicationDomain.currentDomain.hasDefinition(p.clsName)) o = new (getDefinitionByName(p.clsName) as Class)();
            }
            catch (e:Error) {}
            if (o == null)
            {
               ProgressFullSprite.close();
               return;
            }
            if (p.callback != null) p.callback.length >= 2 ? p.callback(o, ApplicationDomain.currentDomain) : p.callback(o);
         }, p.clsName || "", function(e:* = null):void
         {
            ProgressFullSprite.close();
         });
      }
   }
}
