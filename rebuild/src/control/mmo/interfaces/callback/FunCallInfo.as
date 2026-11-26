package mmo.interfaces.callback
{
   /**
    * REBUILT (lost with the 2013 play.swf; the later interfaces' API): a function to call later, on
    * an object, with its arguments (SceneLoad_Helper calls it once the scene it loads is up; the
    * later activities' MovieHelper and FirstMovie at a film's end).
    */
   public class FunCallInfo
   {
      private var fn:Function;
      private var thisObj:*;
      private var params:Array;

      public function FunCallInfo(fn:Function, thisObj:* = null, params:Array = null)
      {
         this.fn = fn;
         this.thisObj = thisObj;
         this.params = params;
      }

      public function apply(args:Array = null):*
      {
         return fn != null ? fn.apply(thisObj, args) : undefined;
      }

      public function invoke():*
      {
         return fn != null ? fn.apply(thisObj, params || []) : undefined;
      }

      public function execute():void
      {
         invoke();
      }

      public function dispose():void
      {
         fn = null;
         thisObj = null;
         params = null;
      }
   }
}
