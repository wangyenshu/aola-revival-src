package mmo.interfaces.callback
{
   /**
    * REBUILT (lost with the 2013 play.swf): a function to call later, with its arguments
    * (SceneLoad_Helper calls it once the scene it loads is up).
    */
   public class FunCallInfo
   {
      private var fn:Function;
      private var args:Array;

      public function FunCallInfo(fn:Function, args:Array = null)
      {
         this.fn = fn;
         this.args = args;
      }

      public function execute():void
      {
         if (fn != null) fn.apply(null, args || []);
      }
   }
}
