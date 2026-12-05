package mmo.interfaces
{
   import flash.system.ApplicationDomain;
   import mmo.interfaces.material.IMaterialService;

   /**
    * REVIVAL. The ServiceContainer of later panels that ask a later service through the container's
    * instance as well as its statics (ServiceContainer.instance.tryGetService(ICorpsPanelService, …),
    * 雷霆挑战's and 万钧挑战's of November 2013): the build renames ServiceContainer to LaterHub in
    * them. Statics and instance alike hand out LaterServices' own services for the later interfaces
    * and the 2013 container's for every other.
    */
   public class LaterHub
   {
      private static var _instance:LaterHub;

      public static function get instance():LaterHub
      {
         if (_instance == null) _instance = new LaterHub();
         return _instance;
      }

      public static function getService(value:*, params:Object = null):*
      {
         return LaterServices.getService(value, params);
      }

      public static function tryGetService(value:*, callback:Function = null, thisObj:* = null, params:Object = null):*
      {
         return LaterServices.tryGetService(value, callback, thisObj, params);
      }

      public static function getMaterialService(type:int):IMaterialService
      {
         return ServiceContainer.getMaterialService(type);
      }

      public function getService(value:*, params:Object = null):*
      {
         return LaterServices.getService(value, params);
      }

      public function tryGetService(value:*, callback:Function = null, thisObj:* = null, params:Object = null):*
      {
         return LaterServices.tryGetService(value, callback, thisObj, params);
      }

      public function tryGetService2D(value:*, domain:ApplicationDomain, callback:Function = null, thisObj:* = null, params:Object = null):*
      {
         return ServiceContainer.instance.tryGetService2D(value, domain, callback, thisObj, params);
      }

      public function tryGetBuyMaterialService(type:int, callback:Function = null, thisObj:* = null, params:Object = null):*
      {
         return ServiceContainer.instance.tryGetBuyMaterialService(type, callback, thisObj, params);
      }

      public function getServices(type:Class):Array
      {
         return ServiceContainer.instance.getServices(type);
      }
      /** The 2013 container's events (onGetService: the 道馆's 兰丁的试炼 opens the 仓库 so). */
      public function addEventListener(type:String, listener:Function, useCapture:Boolean = false, priority:int = 0, useWeakReference:Boolean = false):void
      {
         Object(ServiceContainer.instance).addEventListener(type, listener, useCapture, priority, useWeakReference);
      }
      public function removeEventListener(type:String, listener:Function, useCapture:Boolean = false):void
      {
         Object(ServiceContainer.instance).removeEventListener(type, listener, useCapture);
      }
   }
}
