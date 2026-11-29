package mmo.framework.comm
{
   /**
    * LATER: the later SocketClient as far as 骇客小黑数字迷阵's panel (activity140620 numbermazepanel)
    * asks it, whose code names this class instead (tools/abc_rename.py, build/all.sh): the January 2013
    * SocketClient's listeners and sendXtMessage, and sendXtMsgAndCallBack(extension, command, callback,
    * params), which the 2013 class lacks: the command's answer to the callback, once.
    */
   public class LaterSocket
   {
      private static var _instance:LaterSocket;

      public static function get instance():LaterSocket
      {
         if (_instance == null) _instance = new LaterSocket();
         return _instance;
      }

      public function addEventListener(type:String, listener:Function, useCapture:Boolean = false, priority:int = 0, useWeakReference:Boolean = false):void
      {
         SocketClient.instance.addEventListener(type, listener, useCapture, priority, useWeakReference);
      }

      public function removeEventListener(type:String, listener:Function, useCapture:Boolean = false):void
      {
         SocketClient.instance.removeEventListener(type, listener, useCapture);
      }

      public function sendXtMessage(extension:String, command:String, params:*, type:String = "xml", room:int = -1):void
      {
         SocketClient.instance.sendXtMessage(extension, command, params, type, room);
      }

      public function sendXtMsgAndCallBack(extension:String, command:String, callback:Function, params:Object = null):void
      {
         var once:Function = function(e:SocketClientEvent):void
         {
            SocketClient.instance.removeEventListener(command, once);
            if (callback != null) callback(e);
         };
         SocketClient.instance.addEventListener(command, once);
         SocketClient.instance.sendXtMessage(extension, command, params == null ? {} : params);
      }

      public function get myUserName():String
      {
         return SocketClient.instance.myUserName;
      }
   }
}
