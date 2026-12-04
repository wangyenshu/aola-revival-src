package mmo.play.petfight
{
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.callback.FunCallInfo;
   import mmo.interfaces.pet.fight.PetFightEvent;

   /**
    * LATER (aola-revival). The later play.swf's SocketListenPetFightContext is lost; 奥天超合体 (June 2014,
    * activity140620/aotiansuperheti) names it: new SocketListenPetFightContext(cmd, endCall).execute(…), the
    * call at the fight's end given the PetFightEvent and the server's message of that command sent during
    * the fight (its result: what a lost fight brought). RECONSTRUCTED as PetFightContext with the message
    * kept; none come, an empty one (params {}).
    */
   public class SocketListenPetFightContext extends PetFightContext
   {
      private var cmd:String;
      private var got:SocketClientEvent;

      public function SocketListenPetFightContext(cmd:String, fightEndCall:FunCallInfo)
      {
         super(fightEndCall);
         this.cmd = cmd;
         SocketClient.instance.addEventListener(cmd, this.onMessage);
      }

      private function onMessage(e:SocketClientEvent):void
      {
         this.got = e;
      }

      override protected function invokeFightCall(e:PetFightEvent):void
      {
         var msg:SocketClientEvent = this.got != null ? this.got : new SocketClientEvent(this.cmd, {});
         this.got = null;
         if (fightEndCall != null) fightEndCall.apply([e, msg]);
      }

      /** At the fight's end (before the call) or when it could not begin: the message is no longer listened for. */
      override public function dispose():void
      {
         SocketClient.instance.removeEventListener(this.cmd, this.onMessage);
         super.dispose();
      }
   }
}
