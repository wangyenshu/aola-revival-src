package mmo.user.namemanager
{
   import flash.events.EventDispatcher;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.InitServiceEvent;
   import mmo.interfaces.user.IUserNameManager;
   import mmo.socketserver.data.User;

   /**
    * REBUILT user/usernamemanager (the January 2013 module is lost): the players' 昵称, the user
    * variable "nn" of each one in the room, as the later copy (2015) keeps them; a name it has
    * not met is its own 昵称 (the revival's 奥拉 are known by their names). Era cards ask it
    * (robot/robotanothermes: the HELLO's 主人).
    */
   public class UserNameManager extends EventDispatcher implements IUserNameManager
   {
      private static const NICK:String = "nn";
      private var nicks:Object = {};

      public function UserNameManager()
      {
         super();
      }

      public function init():void
      {
         SocketClient.instance.addEventListener(SocketClientEvent.onJoinRoom, onJoinRoom);
         SocketClient.instance.addEventListener(SocketClientEvent.onUserEnterRoom, onUserEnterRoom);
         SocketClient.instance.addEventListener(SocketClientEvent.onUserVariablesUpdate, onVariables);
         dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited, {}));
      }

      private function keep(u:User):void
      {
         if (u == null) return;
         var n:* = u.getVariable(NICK);
         if (n != null && String(n) != "") nicks[u.getName()] = String(n);
      }

      private function onJoinRoom(e:SocketClientEvent):void
      {
         try
         {
            keep(SocketClient.instance.currentUser);
            var list:Array = SocketClient.instance.activeRoom.getUserList();
            for (var k:String in list) keep(list[k] as User);
         }
         catch (err:Error) {}
      }

      private function onUserEnterRoom(e:SocketClientEvent):void
      {
         keep(e.params.user as User);
      }

      private function onVariables(e:SocketClientEvent):void
      {
         keep(e.params.user as User);
      }

      public function setNickName(name:String, nick:String):void
      {
         nicks[name] = nick;
      }

      public function getNickName(name:String):String
      {
         if (nicks[name] != null) return nicks[name];
         try
         {
            var u:User = SocketClient.instance.activeRoom.getUser(name);
            if (u != null && u.getVariable(NICK)) return String(u.getVariable(NICK));
         }
         catch (err:Error) {}
         return name;
      }

      public function getSign():void {}

      public function getNicknameByName(name:String):void {}

      public function getNameById(ids:Array):void {}

      public function changeNickname(nick:String):void {}
   }
}
