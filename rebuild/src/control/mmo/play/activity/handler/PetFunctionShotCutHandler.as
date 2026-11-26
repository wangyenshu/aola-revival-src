package mmo.play.activity.handler
{
   import flash.display.DisplayObjectContainer;
   import flash.events.MouseEvent;
   import mmo.common.act_operation.PetFunctionShortcut;

   /**
    * REVIVAL. The later play.swf's PetFunctionShotCutHandler: a panel's 治疗, 背包, 仓库 and 孵化
    * buttons (by name). Its later 布阵, 召唤师 and boss video buttons do nothing here.
    */
   public class PetFunctionShotCutHandler
   {
      private var _panel:DisplayObjectContainer;

      public function PetFunctionShotCutHandler(panel:DisplayObjectContainer, videoId:int = 0, videoCallback:Function = null)
      {
         _panel = panel;
         _panel.addEventListener(MouseEvent.CLICK, onClick);
      }

      private function onClick(e:MouseEvent):void
      {
         switch (String(e.target.name).toLowerCase())
         {
            case "btncure":
               PetFunctionShortcut.tryCure();
               break;
            case "btnpackage":
            case "btnpack":
               PetFunctionShortcut.openPetPackage();
               break;
            case "btnstore":
            case "btnstorage":
               PetFunctionShortcut.tryOpenPetStore();
               break;
            case "btnhatch":
            case "btnfuhua":
               PetFunctionShortcut.openPetEgg();
         }
      }

      public function dispose():void
      {
         if (_panel) _panel.removeEventListener(MouseEvent.CLICK, onClick);
         _panel = null;
      }
   }
}
