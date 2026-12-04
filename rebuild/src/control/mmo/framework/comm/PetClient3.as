package mmo.framework.comm
{
   /**
    * LATER (aola-revival): the later client's PetClient3, of which the panels of 双生进化 (January 2014,
    * activity140123/doublelive) use checkHavePets: PetExtension2 54e_6 {rid: "1893,1902"}, answered
    * {res: "1,0"}, whether the player has a 亚比 of each (the server's pets.ts). As the later class has it.
    */
   public class PetClient3
   {
      private static const EXTENSION_NAME:String = "PetExtension2";

      private static var _instance:PetClient3 = null;

      public static const CMD_CHECK_HAVE_PETS:String = "54e_6";

      public function PetClient3()
      {
         super();
      }

      public static function get instance():PetClient3
      {
         if (_instance == null)
         {
            _instance = new PetClient3();
         }
         return _instance;
      }

      private function sendMsg(cmd:String, params:Object):void
      {
         SocketClient.instance.sendXtMessage(EXTENSION_NAME, cmd, params);
      }

      public function checkHavePets(races:Array):void
      {
         var rid:String = "";
         for each (var race:int in races)
         {
            rid += race;
            rid += ",";
         }
         if (races.length > 0)
         {
            rid = rid.substr(0, rid.length - 1);
         }
         this.sendMsg(CMD_CHECK_HAVE_PETS, {"rid": rid});
      }
   }
}
