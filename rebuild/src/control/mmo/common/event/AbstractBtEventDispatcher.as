package mmo.common.event
{
   import flash.events.EventDispatcher;

   /**
    * REVIVAL (aola-revival). The later common library's AbstractBtEventDispatcher (internal, as there),
    * which its BtEventDispatcher extends: the later activities' classes that extend BtEventDispatcher
    * name it when they are made (暗影匣's ShadowBox_EventDispatcher). An EventDispatcher that
    * remembers its listeners.
    */
   internal class AbstractBtEventDispatcher extends EventDispatcher
   {
      protected var functions:Object = {};

      public function AbstractBtEventDispatcher()
      {
         super();
      }

      override public function addEventListener(type:String, listener:Function, useCapture:Boolean = false, priority:int = 0, useWeakReference:Boolean = false):void
      {
         super.addEventListener(type, listener, useCapture, priority, useWeakReference);
         if (useWeakReference) return;
         var list:Vector.<Function> = functions[type] as Vector.<Function>;
         if (list == null) functions[type] = list = new Vector.<Function>();
         if (list.indexOf(listener) < 0) list.push(listener);
      }

      override public function removeEventListener(type:String, listener:Function, useCapture:Boolean = false):void
      {
         super.removeEventListener(type, listener, useCapture);
         var list:Vector.<Function> = functions[type] as Vector.<Function>;
         if (list == null) return;
         var i:int = list.indexOf(listener);
         if (i >= 0) list.splice(i, 1);
         if (list.length == 0) delete functions[type];
      }
   }
}
