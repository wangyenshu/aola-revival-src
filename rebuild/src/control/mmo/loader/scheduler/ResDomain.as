package mmo.loader.scheduler
{
   import flash.system.ApplicationDomain;

   /** REVIVAL. The later loader's choice of the domain a file loads into (天启之心's quests name it). */
   public class ResDomain
   {
      public var domain:ApplicationDomain;

      public function ResDomain(domain:ApplicationDomain = null)
      {
         this.domain = domain;
      }

      /** The main domain (黑翼社's panels and 瞳术道馆's room hand it to SimpleCLParam.resDomain). */
      public static function get currentDomain():ResDomain
      {
         return new ResDomain(ApplicationDomain.currentDomain);
      }
   }
}
