package mmo.activity130725.sdqlw.pl
{
   import flash.display.Sprite;
   import mmo.interfaces.IShowDataPanel;

   /**
    * REVIVAL. A stand-in for the panel of a later activity (activityres/activity130725/sdqlw/sdqlw_main,
    * July 2013, lost) that 飞天奇奇 (game/flyingqiqi, a later copy) opens when one leaves it: nothing is
    * shown and the game's loading sign closes.
    */
   public class SDQLW_Main extends Sprite implements IShowDataPanel
   {
      public function showPanelByData(data:Object):void
      {
      }

      public function dispose():void
      {
      }
   }
}
