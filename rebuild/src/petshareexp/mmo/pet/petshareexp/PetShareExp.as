package mmo.pet.petshareexp
{
   import flash.events.EventDispatcher;
   import mmo.interfaces.IShowPanel;
   import mmo.revival.RExpPanel;

   /**
    * REBUILT pet/petshareexp (ServiceConfig "PetShareExp"): the HELLO's 经验分配 panel, which quest 21
    * opens (task21 Task27Initialler) and waits on (NewbieEvent.ON_CLOSE_SHARE_EXP_PANEL). The 2013
    * module is lost; the panel is the revival's 经验分配器 (mmo.revival.RExpPanel), which says it
    * closed as that event.
    */
   public class PetShareExp extends EventDispatcher implements IShowPanel
   {
      public function PetShareExp()
      {
         super();
      }

      public function showPanel():void
      {
         RExpPanel.show();
      }
   }
}
